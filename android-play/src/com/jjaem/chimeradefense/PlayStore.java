package com.jjaem.chimeradefense;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import androidx.webkit.JavaScriptReplyProxy;
import com.android.billingclient.api.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.spec.X509EncodedKeySpec;
import java.util.*;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

// PRODUCT is a non-consumable cosmetic. PACKS are consumable game currency.
// The game may only name one of these IDs. It never supplies a price and never sees a purchase token.
//
// A pack is granted in this order, so a paid purchase can be neither lost nor granted twice:
//   Play reports PURCHASED -> the game gets { receipt, id, count } -> the game saves it and answers granted:<receipt>
//   -> the receipt is written to `granted` -> the purchase is consumed, which also acknowledges it.
// If the app stops anywhere in between, the next Play query starts again from the first unfinished step.
final class PlayStore implements PurchasesUpdatedListener {
    static final String PRODUCT = "chimera.boss.themes.v1";
    static final List<String> PACKS = Collections.unmodifiableList(Arrays.asList(
        "chimera.essence.300.v1", "chimera.essence.1000.v1", "chimera.soul.100.v1", "chimera.soul.300.v1"));
    private static final String GRANTED = "granted_receipts";
    private final Activity host;
    private final BillingClient client;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final SharedPreferences cache;
    private JavaScriptReplyProxy receiver;
    private ProductDetails details;
    private ProductDetails.OneTimePurchaseOfferDetails option;
    private boolean closed, connecting, inFlow, owned, pending, checked, syncing, resumed;
    private String acknowledging;
    private int generation;
    private String status = "checking", packStatus = "checking";
    private String flow = PRODUCT;   // the product of the current or last purchase flow
    private final Map<String, ProductDetails> packDetails = new HashMap<>();
    private final Map<String, ProductDetails.OneTimePurchaseOfferDetails> packOffers = new HashMap<>();
    private final Set<String> packPending = new HashSet<>();
    private final Map<String, Purchase> packPaid = new LinkedHashMap<>();   // receipt -> paid, not consumed yet
    private final Set<String> consuming = new HashSet<>();

    PlayStore(Activity activity) {
        host = activity;
        cache = host.getSharedPreferences("play_entitlements", Activity.MODE_PRIVATE);
        owned = cache.getBoolean(PRODUCT, false);
        client = BillingClient.newBuilder(host)
            .setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection().build();
    }

    void command(String command, JavaScriptReplyProxy reply) {
        if (closed || command == null) return;
        receiver = reply;
        if (command.startsWith("purchase:")) { buy(command.substring(9)); return; }
        if (command.startsWith("granted:")) { granted(command.substring(8)); return; }
        switch (command) {
            case "listen": send(); break;
            case "refresh": if (!inFlow) refresh(); break;
            case "purchase": buy(PRODUCT); break;
        }
    }

    private void send() {
        if (receiver == null || closed) return;
        boolean open = resumed && client.isReady() && checked && !syncing && !inFlow;
        try {
            JSONObject packs = new JSONObject();
            for (String id : PACKS) {
                ProductDetails.OneTimePurchaseOfferDetails offer = packOffers.get(id);
                if (offer == null) continue;
                packs.put(id, new JSONObject().put("price", offer.getFormattedPrice())
                    .put("pending", packPending.contains(id))
                    .put("canBuy", open && !packPending.contains(id) && !holds(id)));
            }
            JSONArray grants = new JSONArray();
            Set<String> done = receipts();
            for (Map.Entry<String, Purchase> paid : packPaid.entrySet()) if (!done.contains(paid.getKey()))
                grants.put(new JSONObject().put("receipt", paid.getKey()).put("id", pack(paid.getValue()))
                    .put("count", paid.getValue().getQuantity()));
            receiver.postMessage(new JSONObject().put("id", PRODUCT)
                .put("price", option == null ? "" : option.getFormattedPrice())
                .put("owned", owned).put("pending", pending)
                .put("canBuy", open && !pending && !owned && option != null && details != null)
                .put("status", status).put("packStatus", packStatus).put("packs", packs).put("grants", grants).toString());
        } catch (JSONException e) { throw new IllegalStateException(e); }
    }

    void resume() { resumed = true; refresh(); }
    void pause() { resumed = false; }
    void close() {
        closed = true;
        receiver = null;
        ui.removeCallbacksAndMessages(null);
        client.endConnection();
    }

    private void refresh() {
        if (closed || connecting) return;
        if (client.isReady()) { query(); return; }
        connecting = true;
        status = packStatus = "checking";
        send();
        client.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult r) {
                ui.post(() -> {
                    if (closed) return;
                    connecting = false;
                    if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) query();
                    else unavailable();
                });
            }
            @Override public void onBillingServiceDisconnected() {
                ui.post(() -> { if (!closed) unavailable(); });
            }
        });
    }

    private void unavailable() {
        generation++;
        connecting = syncing = inFlow = checked = false;
        status = packStatus = "offline";
        details = null;
        option = null;
        packDetails.clear();
        packOffers.clear();
        send();
    }

    private void query() {
        int seq = ++generation;
        syncing = true;
        checked = false;
        details = null;
        option = null;
        packDetails.clear();
        packOffers.clear();
        status = packStatus = "checking";
        send();
        List<QueryProductDetailsParams.Product> products = new ArrayList<>();
        products.add(product(PRODUCT));
        for (String id : PACKS) products.add(product(id));
        client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder()
            .setProductList(products).build(), (r, data) -> ui.post(() -> {
                if (closed || seq != generation) return;
                if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    for (ProductDetails entry : data.getProductDetailsList()) {
                        ProductDetails.OneTimePurchaseOfferDetails offer = permanent(entry);
                        if (offer == null) continue;
                        if (PRODUCT.equals(entry.getProductId())) { details = entry; option = offer; }
                        else if (PACKS.contains(entry.getProductId())) {
                            packDetails.put(entry.getProductId(), entry);
                            packOffers.put(entry.getProductId(), offer);
                        }
                    }
                }
                if (checked && !owned && !pending) status = option == null ? "unlisted" : "ready";
                if (checked) packStatus = packState();
                send();
            }));
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.INAPP).build(), (r, purchases) -> ui.post(() -> {
                if (closed || seq != generation) return;
                syncing = false;
                inFlow = false;
                if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    status = packStatus = "offline";
                    send();
                    return;
                }
                checked = true;
                Purchase paid = null;
                pending = false;
                packPending.clear();
                packPaid.clear();
                for (Purchase p : purchases) {
                    if (!host.getPackageName().equals(p.getPackageName()) ||
                        p.getPurchaseToken().isEmpty() || !signed(p)) continue;
                    String pack = pack(p);
                    if (pack != null) {
                        if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) packPending.add(pack);
                        if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) packPaid.put(receipt(p), p);
                        continue;
                    }
                    if (!p.getProducts().contains(PRODUCT)) continue;
                    if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) paid = p;
                    if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) pending = true;
                }
                // Only the Play query can grant or revoke access. A failed connection keeps the last good state.
                owned = paid != null;
                if (owned) pending = false;
                cache.edit().putBoolean(PRODUCT, owned).apply();
                status = owned ? "owned" : pending ? "pending" : option == null ? "unlisted" : "ready";
                packStatus = packState();
                if (paid != null && !paid.isAcknowledged()) acknowledge(paid.getPurchaseToken());
                // The game already saved these, but the purchase was not consumed last time.
                Set<String> done = receipts();
                for (String receipt : new ArrayList<>(packPaid.keySet())) if (done.contains(receipt)) consume(receipt);
                send();
            }));
    }

    private static QueryProductDetailsParams.Product product(String id) {
        return QueryProductDetailsParams.Product.newBuilder()
            .setProductId(id).setProductType(BillingClient.ProductType.INAPP).build();
    }

    // The permanent purchase option: no rental and no time-limited promotion.
    private static ProductDetails.OneTimePurchaseOfferDetails permanent(ProductDetails entry) {
        List<ProductDetails.OneTimePurchaseOfferDetails> offers = entry.getOneTimePurchaseOfferDetailsList();
        if (offers != null) for (ProductDetails.OneTimePurchaseOfferDetails offer : offers)
            if (offer.getRentalDetails() == null && offer.getOfferId() == null) return offer;
        return null;
    }

    private static String pack(Purchase p) {
        for (String id : p.getProducts()) if (PACKS.contains(id)) return id;
        return null;
    }

    private boolean holds(String id) {
        for (Purchase p : packPaid.values()) if (id.equals(pack(p))) return true;
        return false;
    }

    private String packState() { return !packPending.isEmpty() ? "pending" : packOffers.isEmpty() ? "unlisted" : "ready"; }

    private Set<String> receipts() { return cache.getStringSet(GRANTED, Collections.emptySet()); }

    // The purchase token itself stays in Android. The game stores this one-way name for it.
    private static String receipt(Purchase p) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(p.getPurchaseToken().getBytes(StandardCharsets.UTF_8));
            StringBuilder name = new StringBuilder();
            for (int i = 0; i < 16; i++) name.append(String.format(Locale.ROOT, "%02x", hash[i]));
            return name.toString();
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }

    // Play signs every purchase. The public key comes from Play Console (see README); without it this check is skipped.
    private boolean signed(Purchase p) {
        String key = host.getString(R.string.play_license_key);
        if (key.isEmpty()) return true;
        try {
            Signature check = Signature.getInstance("SHA1withRSA");
            check.initVerify(KeyFactory.getInstance("RSA").generatePublic(
                new X509EncodedKeySpec(android.util.Base64.decode(key, android.util.Base64.DEFAULT))));
            check.update(p.getOriginalJson().getBytes(StandardCharsets.UTF_8));
            return check.verify(android.util.Base64.decode(p.getSignature(), android.util.Base64.DEFAULT));
        } catch (GeneralSecurityException | IllegalArgumentException e) { return false; }
    }

    private void granted(String receipt) {
        if (!packPaid.containsKey(receipt)) return;
        Set<String> done = new HashSet<>(receipts());
        done.add(receipt);
        if (cache.edit().putStringSet(GRANTED, done).commit()) consume(receipt);
        send();
    }

    private void consume(String receipt) {
        Purchase p = packPaid.get(receipt);
        if (p == null || !consuming.add(receipt)) return;
        client.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(),
            (r, token) -> ui.post(() -> {
                consuming.remove(receipt);
                if (closed) return;
                int code = r.getResponseCode();
                if (code == BillingClient.BillingResponseCode.OK || code == BillingClient.BillingResponseCode.ITEM_NOT_OWNED)
                    packPaid.remove(receipt);
                else ui.postDelayed(() -> { if (!closed && resumed) consume(receipt); }, 60000);
                send();
            }));
    }

    private void acknowledge(String token) {
        if (token.equals(acknowledging)) return;
        acknowledging = token;
        client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build(),
            r -> ui.post(() -> {
                if (closed || !token.equals(acknowledging)) return;
                acknowledging = null;
                if (owned && r.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    status = "retry";
                    send();
                    ui.postDelayed(() -> { if (!closed && resumed && owned && "retry".equals(status)) refresh(); }, 60000);
                }
            }));
    }

    private void buy(String id) {
        boolean theme = PRODUCT.equals(id);
        if (!theme && !PACKS.contains(id)) return;
        if (inFlow || syncing || !checked || !resumed ||
            (theme ? pending || owned : packPending.contains(id) || holds(id))) { send(); return; }
        ProductDetails product = theme ? details : packDetails.get(id);
        ProductDetails.OneTimePurchaseOfferDetails offer = theme ? option : packOffers.get(id);
        if (!client.isReady() || product == null || offer == null) { refresh(); return; }
        BillingFlowParams.ProductDetailsParams.Builder line =
            BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product);
        String token = offer.getOfferToken();
        if (token != null && !token.isEmpty()) line.setOfferToken(token);
        inFlow = true;
        flow = id;
        flowStatus("paying");
        send();
        BillingResult started = client.launchBillingFlow(host, BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(Collections.singletonList(line.build())).build());
        if (started.getResponseCode() != BillingClient.BillingResponseCode.OK) result(started);
    }

    private void flowStatus(String next) { if (PRODUCT.equals(flow)) status = next; else packStatus = next; }

    @Override public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        ui.post(() -> { if (!closed) result(result); });
    }

    private void result(BillingResult r) {
        inFlow = false;
        switch (r.getResponseCode()) {
            case BillingClient.BillingResponseCode.OK:
            case BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED: refresh(); break;
            case BillingClient.BillingResponseCode.USER_CANCELED: flowStatus("cancelled"); send(); break;
            default: checked = false; flowStatus("error"); send();
        }
    }
}

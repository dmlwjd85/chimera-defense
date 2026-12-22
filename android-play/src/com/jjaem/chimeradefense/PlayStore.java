package com.jjaem.chimeradefense;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import androidx.webkit.JavaScriptReplyProxy;
import com.android.billingclient.api.*;
import java.util.Collections;
import java.util.List;
import org.json.JSONObject;

// Non-consumable, cosmetic-only. The game never supplies an SKU, a price or a receipt.
final class PlayStore implements PurchasesUpdatedListener {
    static final String PRODUCT = "chimera.boss.themes.v1";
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
    private String status = "checking";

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
        switch (command) {
            case "listen": send(); break;
            case "refresh": if (!inFlow) refresh(); break;
            case "purchase": buy(); break;
        }
    }

    private void send() {
        if (receiver == null || closed) return;
        String price = option == null ? "" : option.getFormattedPrice();
        boolean canBuy = resumed && client.isReady() && checked && !syncing && !inFlow &&
            !pending && !owned && option != null && details != null;
        String payload = "{\"id\":" + JSONObject.quote(PRODUCT) + ",\"price\":" + JSONObject.quote(price)
            + ",\"owned\":" + owned + ",\"pending\":" + pending + ",\"canBuy\":" + canBuy
            + ",\"status\":" + JSONObject.quote(status) + "}";
        receiver.postMessage(payload);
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
        status = "checking";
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
        status = "offline";
        details = null;
        option = null;
        send();
    }

    private void query() {
        int seq = ++generation;
        syncing = true;
        checked = false;
        details = null;
        option = null;
        status = "checking";
        send();
        QueryProductDetailsParams.Product product = QueryProductDetailsParams.Product.newBuilder()
            .setProductId(PRODUCT).setProductType(BillingClient.ProductType.INAPP).build();
        client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder()
            .setProductList(Collections.singletonList(product)).build(), (r, data) -> ui.post(() -> {
                if (closed || seq != generation) return;
                if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    for (ProductDetails entry : data.getProductDetailsList()) {
                        if (!PRODUCT.equals(entry.getProductId())) continue;
                        List<ProductDetails.OneTimePurchaseOfferDetails> offers = entry.getOneTimePurchaseOfferDetailsList();
                        if (offers == null) continue;
                        for (ProductDetails.OneTimePurchaseOfferDetails offer : offers) {
                            if (offer.getRentalDetails() == null && offer.getOfferId() == null) {
                                details = entry;
                                option = offer;
                                break;
                            }
                        }
                    }
                }
                if (checked && !owned && !pending) status = option == null ? "unlisted" : "ready";
                send();
            }));
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.INAPP).build(), (r, purchases) -> ui.post(() -> {
                if (closed || seq != generation) return;
                syncing = false;
                inFlow = false;
                if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    status = "offline";
                    send();
                    return;
                }
                checked = true;
                Purchase paid = null;
                pending = false;
                for (Purchase p : purchases) {
                    if (!host.getPackageName().equals(p.getPackageName()) ||
                        !p.getProducts().contains(PRODUCT) || p.getPurchaseToken().isEmpty()) continue;
                    if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) paid = p;
                    if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) pending = true;
                }
                // Only the Play query can grant or revoke access. A failed connection keeps the last good state.
                owned = paid != null;
                if (owned) pending = false;
                cache.edit().putBoolean(PRODUCT, owned).apply();
                status = owned ? "owned" : pending ? "pending" : option == null ? "unlisted" : "ready";
                if (paid != null && !paid.isAcknowledged()) acknowledge(paid.getPurchaseToken());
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

    private void buy() {
        if (inFlow || pending || owned || syncing || !checked || !resumed) { send(); return; }
        if (!client.isReady() || details == null || option == null) { refresh(); return; }
        BillingFlowParams.ProductDetailsParams.Builder line =
            BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(details);
        String offer = option.getOfferToken();
        if (offer != null && !offer.isEmpty()) line.setOfferToken(offer);
        inFlow = true;
        status = "paying";
        send();
        BillingResult started = client.launchBillingFlow(host, BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(Collections.singletonList(line.build())).build());
        if (started.getResponseCode() != BillingClient.BillingResponseCode.OK) result(started);
    }

    @Override public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        ui.post(() -> { if (!closed) result(result); });
    }

    private void result(BillingResult r) {
        inFlow = false;
        switch (r.getResponseCode()) {
            case BillingClient.BillingResponseCode.OK:
            case BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED: refresh(); break;
            case BillingClient.BillingResponseCode.USER_CANCELED: status = "cancelled"; send(); break;
            default: checked = false; status = "error"; send();
        }
    }
}

// 스토어 앱(Capacitor) 쪽 규칙: 앱 안인지, 뒤로 가기 단추, 앱에 안 싣는 그림, 광고·결제·구글 로그인 설정
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isNativeApp, backAction, rawArtUnused, storeConfig, adInitOptions, adRequest, googleSignInAllowed } from '../src/logic/nativeApp.js';

test('앱 안인지: 웹에서는 아니고, 앱이 넣어 주는 다리가 있으면 맞음', () => {
  assert.equal(isNativeApp(undefined), false);
  assert.equal(isNativeApp({}), false);
  assert.equal(isNativeApp({ Capacitor: { isNativePlatform: () => false } }), false);
  assert.equal(isNativeApp({ Capacitor: { isNativePlatform: () => true } }), true);
  assert.equal(isNativeApp({ Capacitor: { isNativePlatform: () => { throw new Error('x'); } } }), false);
});

test('뒤로 가기: 열린 창부터 닫고, 싸움 중이면 멈춤, 타이틀이면 앱을 내림', () => {
  assert.equal(backAction({ keys: ['Title'], overlayOpen: true }), 'closeOverlay');
  assert.equal(backAction({ keys: ['Battle', 'HomeOverlay'], askOpen: true, pausable: true }), 'closeAsk');
  assert.equal(backAction({ keys: ['Battle', 'HomeOverlay'], pauseOpen: true, pausable: true }), 'resume');
  assert.equal(backAction({ keys: ['Battle', 'HomeOverlay'], pausable: true }), 'pause');
  assert.equal(backAction({ keys: ['Title', 'HomeOverlay'] }), 'minimize');
  assert.equal(backAction({ keys: ['StageSelect', 'HomeOverlay'] }), 'home');
  assert.equal(backAction({ keys: ['Boot'] }), 'none');
  assert.equal(backAction({ keys: ['Opening', 'HomeOverlay'] }), 'none');
  assert.equal(backAction({ keys: ['HomeOverlay'] }), 'none');
  assert.equal(backAction(), 'none');
});

test('앱에 안 싣는 그림: 묶음에 든 그림과 옛 조립·유닛 원본만', () => {
  assert.equal(rawArtUnused('bg-forest', true), true);
  assert.equal(rawArtUnused('bg-forest', false), false);
  assert.equal(rawArtUnused('rig-wolf', false), true);
  assert.equal(rawArtUnused('unit-slime', false), true);
  assert.equal(rawArtUnused('story-1', false), false);
});

test('앱 설정: 빠진 값은 꺼짐·어린이 포함으로', () => {
  const c = storeConfig(null);
  assert.equal(c.childDirected, true);
  assert.equal(c.ads.enabled, false);
  assert.equal(c.ads.testing, true);
  assert.equal(c.purchases.enabled, false);
  assert.deepEqual(c.purchases.products, []);
  assert.equal(c.googleSignIn.enabled, false);
  // 'true' 같은 글자는 켜짐으로 치지 않음
  assert.equal(storeConfig({ ads: { enabled: 'true' } }).ads.enabled, false);
  assert.deepEqual(storeConfig({ purchases: { products: [{ id: ' gem_100 ', consumable: true }, { id: '' }, null, { id: 'no_ads' }] } }).purchases.products,
    [{ id: 'gem_100', consumable: true }, { id: 'no_ads', consumable: false }]);
});

test('저장소에 든 앱 설정은 모두 꺼져 있고 진짜 ID가 없음', () => {
  const c = storeConfig(JSON.parse(readFileSync(new URL('../public/data/app.json', import.meta.url), 'utf8')));
  assert.equal(c.childDirected, true);
  assert.equal(c.ads.enabled, false);
  assert.equal(c.purchases.enabled, false);
  assert.equal(c.googleSignIn.enabled, false);
  assert.equal(c.ads.units.rewarded + c.ads.units.interstitial + c.googleSignIn.webClientId, '');
});

test('광고: 꺼져 있으면 부르지 않음', () => {
  assert.equal(adRequest(storeConfig({}), 'rewarded'), null);
});

test('광고: 어린이 포함 앱이면 어린이용 취급 + 모든 연령 광고 + 맞춤 광고 끔', () => {
  const c = storeConfig({ childDirected: true, ads: { enabled: true, testing: false, units: { rewarded: 'ca-app-pub-1/2' } } });
  assert.deepEqual(adInitOptions(c), { tagForChildDirectedTreatment: true, tagForUnderAgeOfConsent: true, maxAdContentRating: 'General' });
  const r = adRequest(c, 'rewarded');
  assert.equal(r.adId, 'ca-app-pub-1/2');
  assert.equal(r.npa, true);
  assert.equal(r.isTesting, false);
  assert.deepEqual(adInitOptions(storeConfig({ childDirected: false })), {});
  assert.equal(adRequest(storeConfig({ childDirected: false, ads: { enabled: true, units: { rewarded: 'x' } } }), 'rewarded').npa, false);
});

test('광고: 시험 중이거나 광고 단위 ID가 비면 시험 광고', () => {
  assert.equal(adRequest(storeConfig({ ads: { enabled: true, testing: true, units: { rewarded: 'x' } } }), 'rewarded').isTesting, true);
  assert.equal(adRequest(storeConfig({ ads: { enabled: true, testing: false } }), 'interstitial').isTesting, true);
});

test('구글 로그인: 어린이 포함 앱에서는 나이 확인을 지난 사람에게만', () => {
  const on = { googleSignIn: { enabled: true, webClientId: 'abc.apps.googleusercontent.com' } };
  assert.equal(googleSignInAllowed(storeConfig(on)), false);
  assert.equal(googleSignInAllowed(storeConfig(on), { adult: true }), true);
  assert.equal(googleSignInAllowed(storeConfig({ ...on, childDirected: false })), true);
  assert.equal(googleSignInAllowed(storeConfig({ childDirected: false, googleSignIn: { enabled: true } })), false);
  assert.equal(googleSignInAllowed(storeConfig({ childDirected: false, googleSignIn: { webClientId: 'abc' } })), false);
});

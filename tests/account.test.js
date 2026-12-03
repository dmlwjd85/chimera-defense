import test from 'node:test';
import assert from 'node:assert/strict';
import { nickFrom, authErrorKo, AUTH_ERR, shortName, signInEmail, signUpEmail, resetPassword, loginEmail, isIdAccount, ID_LOGIN, ID_DOMAIN } from '../src/net/account.js';

test('별명: 적은 값 · 이메일 앞부분 · 비면 지구본지기', () => {
  assert.equal(nickFrom('fox@example.com', '산군'), '산군');
  assert.equal(nickFrom('fox@example.com', '  구미호  '), '구미호');
  assert.equal(nickFrom('test+abc@example.com', ''), 'test+abc');
  assert.equal(nickFrom('verylongprefixname@example.com', ''), 'verylongpref');
  assert.equal(nickFrom('', ''), '지구본지기');
  assert.equal(nickFrom('a@b.c', '1234567890123'), '123456789012');
});

test('로그인 오류를 한국어로', () => {
  assert.equal(authErrorKo('auth/wrong-password'), '비밀번호가 맞지 않아요');
  assert.equal(authErrorKo('auth/user-not-found'), '이 아이디(이메일)로 만든 계정이 없어요');
  assert.equal(authErrorKo('auth/email-already-in-use'), '이미 있는 아이디(이메일)예요');
  assert.equal(authErrorKo('auth/weak-password'), '비밀번호는 6자 이상이어야 해요');
  assert.equal(authErrorKo('auth/invalid-email'), '이메일 주소를 다시 확인해 주세요');
  assert.equal(authErrorKo('auth/too-many-requests'), '잠시 뒤에 다시 시도해 주세요');
  assert.equal(authErrorKo('auth/invalid-credential'), '아이디(이메일) 또는 비밀번호가 맞지 않아요');
  assert.equal(authErrorKo('없는코드'), '로그인하지 못했어요. 잠시 뒤 다시 해 주세요');
  for (const k of ['auth/wrong-password', 'auth/user-not-found', 'auth/email-already-in-use', 'auth/weak-password', 'auth/invalid-email', 'auth/too-many-requests']) {
    assert.ok(AUTH_ERR[k]);
  }
});

test('이메일 칸이 비었거나 형식이 다르면 Firebase 전에 막음', async () => {
  assert.equal((await signInEmail('', 'abcdef')).code, 'auth/missing-email');
  assert.equal((await signInEmail('not mail', 'abcdef')).code, 'auth/invalid-id');   // 아이디 로그인(테스트 단계): 띄어쓰기는 안 됨
  assert.equal((await signInEmail('a@b', 'abcdef')).code, 'auth/invalid-email');
  assert.equal((await signInEmail('a@b.c', '')).code, 'auth/missing-password');
  assert.equal((await signUpEmail('a@b.c', '123')).code, 'auth/weak-password');
  assert.equal((await resetPassword('bad')).code, 'auth/id-no-reset');   // @ 없으면 아이디로 봄
  assert.equal((await resetPassword('bad@x')).code, 'auth/invalid-email');
});

test('짧은 이름은 별명 또는 이메일 앞 8자', () => {
  assert.equal(shortName({ displayName: '산군지기', email: 'a@b.c' }), '산군지기');
  assert.equal(shortName({ email: 'chimera@example.com' }), 'chimera');
  assert.equal(shortName({ displayName: 'abcdefghij' }), 'abcdefgh');
});

test('account: 아이디 로그인(테스트 단계) — 아이디는 가짜 주소로, 이메일은 그대로', async () => {
  assert.equal(ID_LOGIN, true);
  assert.equal(loginEmail('Test1'), `test1@${ID_DOMAIN}`);
  assert.equal(loginEmail('  kid_07 '), `kid_07@${ID_DOMAIN}`);
  assert.equal(loginEmail('fox@example.com'), 'fox@example.com');
  assert.equal(loginEmail('ab'), null);            // 너무 짧음
  assert.equal(loginEmail('한글아이디'), null);     // 영어·숫자만
  assert.equal(loginEmail('a'.repeat(21)), null);
  assert.ok(isIdAccount(`test1@${ID_DOMAIN}`) && !isIdAccount('fox@example.com'));
  assert.equal(shortName({ email: `test1@${ID_DOMAIN}` }), 'test1');
  assert.equal((await resetPassword('test1')).code, 'auth/id-no-reset');
  assert.equal((await signUpEmail('ab', 'abcdef')).code, 'auth/invalid-id');
});

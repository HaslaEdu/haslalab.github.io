/* The class page (practice.js, #/classes): 지금 회의 시작 with a pasted Meet or Zoom link (meetLinkOf), the 귓속말 tab,
   the 자료 and 구성원 tabs, and the ko and en strings for them. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const T=require('../practice-tools.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const practice=read('practice.js');

test('meetLinkOf: the first https Meet, Zoom, Teams or Webex link in pasted text',()=>{
  assert.deepEqual(T.meetLinkOf('https://meet.google.com/abc-defg-hij'),{url:'https://meet.google.com/abc-defg-hij',provider:'meet'});
  assert.deepEqual(T.meetLinkOf('Join Zoom Meeting\nhttps://us05web.zoom.us/j/123456789?pwd=Xy.\nMeeting ID: 123'),{url:'https://us05web.zoom.us/j/123456789?pwd=Xy',provider:'zoom'});
  assert.equal(T.meetLinkOf('https://teams.microsoft.com/l/meetup-join/x').provider,'teams');
  assert.equal(T.meetLinkOf('https://acme.webex.com/meet/kim').provider,'webex');
  for(const bad of ['','http://meet.google.com/abc','https://evil.com/meet.google.com','https://zoom.us.evil.com/j/1','https://u:p@zoom.us/j/1','https://zoom.us:8443/j/1','javascript:alert(1)',null])
    assert.equal(T.meetLinkOf(bad),null,String(bad));
});

test('every new class-page string is in both the ko and the en table',()=>{
  const lines=practice.split('\n'),ko=lines.find(l=>/^\s*tabClass:'학급'/.test(l)),en=lines.find(l=>/^\s*tabClass:'Class'/.test(l));
  assert.ok(ko&&en);
  const keys=s=>new Set([...s.matchAll(/(?:^|,)\s*([A-Za-z_]+):/g)].map(m=>m[1]));
  const K=keys(ko),E=keys(en);
  for(const k of ['clLiveStart','clLiveOpenMeet','clLiveOpenZoom','clLivePaste','clLiveShare','clLiveAutoMeet','clLiveAutoZoom','clLiveEnd','clFiles','clMembers','clWhisper','clWhisperTo','clWhisperSend','clNewCode','clInviteOnly','clJoinCode',
    'cl_meet_api_off','cl_meet_api_failed','cl_meet_state_invalid','cl_bad_whisper','cl_invite_expired','cl_invite_used_up'])
    {assert.ok(K.has(k),'ko '+k);assert.ok(E.has(k),'en '+k);}
  assert.deepEqual([...K].filter(k=>/^cl/.test(k)&&!E.has(k)),[],'ko keys missing in en');
  assert.deepEqual([...E].filter(k=>/^cl/.test(k)&&!K.has(k)),[],'en keys missing in ko');
});

test('the class page wires the live meeting, the whisper tab and the group tabs',()=>{
  assert.match(practice,/href="https:\/\/meet\.google\.com\/new"/);
  assert.match(practice,/href="https:\/\/zoom\.us\/start\/videomeeting"/);
  assert.match(practice,/meetLinkOf/);
  assert.match(practice,/\/live\/start/);assert.match(practice,/\/live\/finish/);assert.match(practice,/\/live\/end/);
  assert.match(practice,/\/whispers/);
  assert.match(practice,/\['whisper',/);
  assert.match(practice,/\['files',tr\('clFiles'\)\],\['people',tr\('clMembers'\)\]/);
});

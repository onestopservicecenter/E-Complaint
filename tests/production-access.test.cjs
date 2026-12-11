// Reuse the Apps Script service mocks; this test does not contact Google.
const fs = require('fs'), path = require('path'), vm = require('vm');
const suite = fs.readFileSync(path.join(__dirname, 'backend.test.cjs'), 'utf8');
const harness = suite.slice(0, suite.indexOf('const admin=login(identity);'));
vm.runInNewContext(harness + `
const originalConfig = JSON.parse(props.get('CONFIG_V2'));
ctx.configureProductionAccess();
const configured = JSON.parse(props.get('CONFIG_V2'));
assert.equal(configured.adminEmail, 'thanaporn.map@thaimooc.ac.th');
assert.equal(configured.sheetId, originalConfig.sheetId);
assert.deepEqual(configured.folders, originalConfig.folders);
const mainAdmin = login({sub:'main-admin', email:'thanaporn.map@thaimooc.ac.th', email_verified:true});
assert.equal(mainAdmin.user.role, 'admin');
for (const email of ['ossc73@gmail.com','kbs.npt170@gmail.com']) {
 const staffUser = login({sub:email, email, email_verified:true});
 assert.equal(staffUser.user.role, 'staff');
 assert.throws(()=>call(staffUser.session,'staffAccounts'),/เฉพาะผู้ดูแล/);
}
for (const email of ['new-citizen@gmail.com','verified@example.org']) {
 const account = login({sub:email, email, email_verified:true});
 assert.equal(account.user.role,'citizen');
 assert.throws(()=>call(account.session,'staffAccounts'),/เฉพาะผู้ดูแล/);
 assert.throws(()=>call(account.session,'configureProductionAccess'),/ไม่พบคำสั่ง/);
}
assert.throws(()=>login({sub:'bad',email:'bad@example.org',email_verified:false}),/ยืนยัน/);
const browserKey=crypto.randomUUID()+crypto.randomUUID();
const challenge=call('','beginLogin',{browserKey});
cache.clear();
identity={sub:'cache-test',email:'cache-test@example.org',email_verified:true};
const data={state:challenge.state,browserKey,code:'one-use-code'};
assert.equal(call('','completeLogin',data).user.role,'citizen');
assert.throws(()=>call('','completeLogin',data),/หมดอายุ/);
call(mainAdmin.session,'saveStaff',{email:'ossc73@gmail.com',displayName:'Staff',active:false,permissions:{}});
ctx.Session.getActiveUser=()=>({getEmail:()=> 'stranger@gmail.com'});
ctx.Session.getEffectiveUser=()=>({getEmail:()=> 'stranger@gmail.com'});
assert.throws(()=>ctx.configureProductionAccess(),/ผู้ดูแล/);
ctx.Session.getActiveUser=()=>({getEmail:()=> 'thanaporn.map@thaimooc.ac.th'});
ctx.Session.getEffectiveUser=()=>({getEmail:()=> 'thanaporn.map@thaimooc.ac.th'});
ctx.configureProductionAccess();
assert.equal(ctx.rows_('Staff').length,2);
assert.equal(ctx.bool_(ctx.rows_('Staff').find(s=>s.email==='ossc73@gmail.com').active),false);
console.log('PASS: designated admin/staff, public Google identities, unverified denial, editor-only setup, repeat-safe setup, persistent one-use challenge, unchanged storage');
`, {require, console, __dirname});

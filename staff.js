let staffTab='cases',staffModule='',casePage=1,selectedIntakeType='';const MODULES={banner:'แบนเนอร์',news:'ข่าวประชาสัมพันธ์',alert:'ข่าวเตือนภัย'},OPS=['view','add','edit','delete'],OPNAMES=['ดู','เพิ่ม','แก้ไข','ลบ'];
function can(module,op,category){if(!user)return false;if(user.role==='admin')return true;return !!(module==='cases'?user.permissions?.cases?.[category]?.[op]:user.permissions?.[module]?.[op])}
function staffMessage(s){$('#staffMessage').textContent=s}
function switchTab(tab){staffTab=tab;if(tab!=='cases')$('#siteManage').open=true;['casesPanel','contentPanel','permissionPanel','settingsPanel'].forEach(id=>$('#'+id).classList.add('hidden'));if(tab==='cases')$('#casesPanel').classList.remove('hidden');else if(MODULES[tab]){staffModule=tab;$('#contentPanel').classList.remove('hidden');$('#contentHeading').textContent=MODULES[tab];$('#contentForm').classList.add('hidden');$('#newContent').hidden=!can(tab,'add');loadStaffContent()}else if(tab==='permissions'){$('#permissionPanel').classList.remove('hidden');loadPermissions()}else if(tab==='settings'){$('#settingsPanel').classList.remove('hidden');loadSiteSettings()}}
document.addEventListener('identity-changed',()=>{const staff=!!user&&['staff','admin'].includes(user.role);$('#workspace').classList.toggle('hidden',!staff);$('#staffGate').classList.toggle('hidden',staff);$('#staffCases').replaceChildren();$('#contentList').replaceChildren();$('#staffHistory').replaceChildren();$('#staffCaseInfo').textContent='';$('#staffTracking').replaceChildren();$('#staffReplyMessage').textContent='';$('#staffReplyMessage').removeAttribute('data-state');if(!staff){$('#staffAccounts').replaceChildren();$('#permissionMatrix').replaceChildren();$('#evidence').replaceChildren();$('#permissionForm').reset();$('#replyForm').reset();$('#contentForm').reset();$('#settingsForm').reset()}if(staff){document.querySelectorAll('[data-tab]').forEach(b=>{const t=b.dataset.tab;b.hidden=t==='cases'?!Object.values(user.permissions?.cases||{}).some(rights=>rights.view)&&user.role!=='admin':['permissions','settings'].includes(t)?user.role!=='admin':!can(t,'view')});switchTab('cases');selectedIntakeType='';renderIntakeTypeTabs()}else if(user)staffMessage('บัญชีนี้ไม่มีสิทธิ์เจ้าหน้าที่')});
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
function renderIntakeTypeTabs(){const tabs=$('#intakeTypeTabs');tabs.replaceChildren();$('#caseSearchPanel').classList.add('hidden');$('#selectedIntakeTitle').classList.add('hidden');for(const [key,label] of Object.entries(INTAKE_LABELS)){const btn=make('button',label);btn.type='button';btn.setAttribute('aria-pressed',String(selectedIntakeType===key));btn.onclick=()=>{selectedIntakeType=key;casePage=1;$('#staffSearch').value='';$('#staffCases').replaceChildren();$('#caseSearchPanel').classList.remove('hidden');$('#selectedIntakeTitle').classList.remove('hidden');$('#selectedIntakeTitle').textContent=label;renderIntakeTypeTabs();loadStaffCases()};tabs.append(btn)}if(selectedIntakeType){$('#caseSearchPanel').classList.remove('hidden');$('#selectedIntakeTitle').classList.remove('hidden');$('#selectedIntakeTitle').textContent=INTAKE_LABELS[selectedIntakeType]}}
async function loadStaffCases(append=false){if(!selectedIntakeType)return;try{const r=await api('staffCases',{intakeType:selectedIntakeType,search:$('#staffSearch').value,page:casePage});if(!append)$('#staffCases').replaceChildren();if(!r.items.length&&!append)$('#staffCases').textContent='ไม่พบเรื่องร้องเรียนในหัวข้อนี้';r.items.forEach(c=>{const a=make('article');a.className='case-card';a.append(make('strong',c.id),make('h3',c.subject),make('span',INTAKE_LABELS[c.category]||c.category),make('span',c.status));const b=make('button','เปิดเรื่อง');b.onclick=()=>openStaffCase(c.id);a.append(b);if(can('cases','delete',c.category)){const del=make('button','ลบเรื่อง');del.onclick=async()=>{if(!confirm('ลบเรื่องนี้ออกจากรายการใช้งาน? ข้อมูลยังเก็บเพื่อการตรวจสอบ'))return;try{await api('deleteCase',{id:c.id});loadStaffCases()}catch(e){notice(e.message)}};a.append(del)}$('#staffCases').append(a)});$('#moreCases').classList.toggle('hidden',!r.more);staffMessage('')}catch(e){staffMessage(e.message)}}
$('#findCases').onclick=()=>{casePage=1;loadStaffCases()};$('#moreCases').onclick=()=>{casePage++;loadStaffCases(true)};
function renderStaffTracking(c) {
  const holder = $('#staffTracking');
  const pdfs = (c.updates || []).flatMap(u => u.files || []).filter(f =>
    f.mime === 'application/pdf' || /\.pdf$/i.test(f.name || '')
  );
  holder.replaceChildren();
  // This QR is a tracking-link QR, not a QR extracted from the PDF.
  // Never show it before a staff reply includes a PDF attachment.
  if (!pdfs.length) return;
  const url = new URL('index.html', location.href);
  url.hash = new URLSearchParams({case: c.id}).toString();
  const link = make('a', 'เปิดหน้าติดตามเรื่องนี้');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  holder.append(make('h3', 'เอกสาร PDF ตอบกลับและลิงก์ติดตาม'), link);
  pdfs.forEach(f => {
    const b = make('button', 'เปิด PDF ตอบกลับ: ' + f.name);
    b.type = 'button';
    b.onclick = () => openFile(f.id, holder).catch(e => notice(e.message));
    holder.append(b);
  });
  if (typeof qrcode !== 'function') return;
  const qr = qrcode(0, 'M');
  qr.addData(url.href);
  qr.make();
  const scale = 8, border = 4, size = qr.getModuleCount();
  const canvas = make('canvas');
  canvas.width = canvas.height = (size + 2 * border) * scale;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#000';
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.isDark(row, col)) context.fillRect((col + border) * scale, (row + border) * scale, scale, scale);
    }
  }
  const data = canvas.toDataURL('image/png');
  const image = make('img');
  image.src = data;
  image.alt = 'QR สำหรับติดตามเรื่อง ' + c.id;
  image.width = image.height = 168;
  const download = make('a', 'ดาวน์โหลด QR ติดตามเรื่อง (PNG)');
  download.className = 'button';
  download.href = data;
  download.download = c.id + '-qr.png';
  const preview = make('p');
  preview.append(image);
  holder.append(preview, download);
}
function renderStaffEvidence(files) {
  const holder = $('#evidence');
  holder.replaceChildren();
  if (!files || !files.length) {
    holder.append(make('p', 'ไม่มีไฟล์หลักฐานแนบ'));
    return;
  }
  holder.append(make('h3', 'ไฟล์หลักฐานจากผู้ร้อง'));
  files.forEach(f => {
    const item = make('div');
    item.className = 'case-evidence-item';
    item.append(make('strong', f.name));
    holder.append(item);
    const isImage = (f.mime || '').startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(f.name || '');
    if (isImage) {
      const imageHolder = make('div');
      item.append(imageHolder);
      openFile(f.id, imageHolder).catch(e => {
        imageHolder.replaceChildren(make('p', 'เปิดภาพตัวอย่างไม่ได้: ' + e.message));
        const retry = make('button', 'ลองเปิดไฟล์อีกครั้ง');
        retry.type = 'button';
        retry.onclick = () => openFile(f.id, imageHolder).catch(x => notice(x.message));
        imageHolder.append(retry);
      });
    } else {
      const b = make('button', 'เปิดหลักฐาน: ' + f.name);
      b.type = 'button';
      b.onclick = () => openFile(f.id, item).catch(e => notice(e.message));
      item.append(b);
    }
  });
}

async function openStaffCase(id){try{const c=await api('staffCase',{id});$('#staffReplyMessage').textContent='';$('#staffReplyMessage').removeAttribute('data-state');$('#staffCaseTitle').textContent=c.id;renderStaffTracking(c);$('#staffCaseInfo').textContent=[c.subject,'หมวด: '+c.category,'ผู้ร้อง: '+c.name,'บัญชี: '+c.email,'โทร: '+c.phone,'สถานที่: '+c.location,c.details,...(c.intakeDetails?['ประเภทแบบฟอร์ม: '+c.intakeDetails.intakeType,...Object.entries(c.intakeDetails.intakeFields||{}).map(([k,v])=>k+': '+v)]:[])].join('\n');renderStaffEvidence(c.evidence);$('#staffHistory').replaceChildren();c.updates.slice().reverse().forEach(u=>{const a=make('article');a.append(make('small',new Date(u.at).toLocaleString('th-TH')+' · '+u.actor),make('h3',u.status),make('pre',u.note),make('pre','บันทึกภายใน: '+u.internal));u.files.forEach(f=>{const b=make('button','ไฟล์ตอบกลับ: '+f.name);b.onclick=()=>openFile(f.id,a).catch(e=>notice(e.message));a.append(b)});(u.links||[]).forEach(l=>{const url=safeLink(l.url);if(url){const link=make('a',l.title+' ↗');link.href=url;link.target='_blank';link.rel='noopener noreferrer';a.append(link)}});$('#staffHistory').append(a)});const form=$('#replyForm');form.reset();form.elements.id.value=c.id;form.elements.requestId.value=uid();form.elements.status.value=c.status;const edit=can('cases','edit',c.category);form.classList.toggle('hidden',!['edit','upload','addLink'].some(op=>can('cases',op,c.category)));form.elements.namedItem('status').disabled=!edit;form.elements.namedItem('internal').disabled=!edit;form.elements.namedItem('files').disabled=!can('cases','upload',c.category);form.elements.namedItem('linkTitle').disabled=!can('cases','addLink',c.category);form.elements.namedItem('linkUrl').disabled=!can('cases','addLink',c.category);if(!$('#staffCaseDialog').open)$('#staffCaseDialog').showModal()}catch(e){staffMessage(e.message)}}
function setStaffReplyMessage(message,state){
  const el=$('#staffReplyMessage');
  el.textContent=message;
  el.dataset.state=state;
  el.closest('.staff-case-footer').scrollIntoView({block:'end'});
}
$('#replyForm').onsubmit=async e=>{
  e.preventDefault();
  const form=e.target,b=form.querySelector('button[type="submit"]'),id=form.elements.id.value;
  b.disabled=true;
  setStaffReplyMessage('กำลังบันทึกข้อมูลและไฟล์ตอบกลับ…','pending');
  try{
    await api('reply',{
      id,requestId:form.elements.requestId.value,
      status:form.elements.namedItem('status').value,
      note:form.elements.namedItem('note').value,
      internal:form.elements.namedItem('internal').value,
      links:form.elements.namedItem('linkUrl').value?[{title:form.elements.namedItem('linkTitle').value||'ลิงก์ประกอบ',url:form.elements.namedItem('linkUrl').value}]:[],
      files:await uploadFiles(form.elements.namedItem('files'))
    });
    // The backend has acknowledged the save; a refresh problem must not imply the save failed.
    setStaffReplyMessage('บันทึกและแจ้งผลสำเร็จแล้ว','success');
    await openStaffCase(id);
    setStaffReplyMessage('บันทึกและแจ้งผลสำเร็จแล้ว','success');
    loadStaffCases();
  }catch(x){
    setStaffReplyMessage(x.message||'ไม่สามารถบันทึกได้ กรุณาตรวจสอบรายการก่อนลองอีกครั้ง','error');
  }finally{b.disabled=false}
};
async function loadStaffContent(){try{const r=await api('staffContent',{type:staffModule});$('#contentList').replaceChildren();r.forEach(c=>{const a=make('article');a.className='case-card';a.append(make('strong',c.title),make('span',c.published?'เผยแพร่':'ฉบับร่าง'));if(can(staffModule,'edit')){const b=make('button','แก้ไข');b.onclick=()=>fillContent(c);a.append(b)}if(can(staffModule,'delete')){const b=make('button','ลบ');b.onclick=async()=>{if(!confirm('ยกเลิกเผยแพร่และลบรายการนี้?'))return;try{await api('deleteContent',{id:c.id});loadStaffContent()}catch(e){notice(e.message)}};a.append(b)}$('#contentList').append(a)})}catch(e){staffMessage(e.message)}}
function fillContent(c={}){const f=$('#contentForm');f.reset();['id','title','body','link','sort'].forEach(k=>f.elements[k].value=c[k]??(k==='sort'?0:''));f.elements.namedItem('published').checked=!!c.published;f.classList.remove('hidden')}
$('#newContent').onclick=()=>fillContent();$('#cancelContent').onclick=()=>$('#contentForm').classList.add('hidden');$('#contentForm').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true;try{const file=f.elements.namedItem('file').files[0];const files=file?await uploadFiles(f.elements.namedItem('file')):[];await api('saveContent',{id:f.elements.id.value,type:staffModule,title:f.elements.namedItem('title').value,body:f.elements.namedItem('body').value,link:f.elements.namedItem('link').value,sort:Number(f.elements.namedItem('sort').value),published:f.elements.namedItem('published').checked,file:files[0]||null});notice('บันทึกแล้ว');$('#contentForm').classList.add('hidden');await loadStaffContent()}catch(x){notice(x.message)}finally{b.disabled=false}};
function matrix(permissions={}){const holder=$('#permissionMatrix');holder.replaceChildren();const groups=[{title:'เนื้อหาเว็บไซต์',ops:['view','add','edit','delete'],labels:['ดู','เพิ่ม','แก้ไข','ลบ'],rows:Object.entries(MODULES).map(([key,label])=>({key,label,module:true}))},{title:'สิทธิ์เรื่องร้องเรียน 4 หัวข้อ',ops:['view','addLink','upload','edit','delete'],labels:['ดู','เพิ่มลิงก์','อัปโหลด','แก้สถานะ / ตอบกลับ','ลบเรื่อง'],rows:Object.entries(INTAKE_LABELS).map(([key,label])=>({key,label,module:false}))}];groups.forEach(g=>{holder.append(make('h3',g.title));const table=make('table'),head=make('tr');['หัวข้อ / ส่วนงาน',...g.labels].forEach(x=>head.append(make('th',x)));table.append(head);g.rows.forEach(r=>{const tr=make('tr');tr.append(make('td',r.label));g.ops.forEach(op=>{const td=make('td'),i=make('input');i.type='checkbox';i.dataset.key=r.key;i.dataset.op=op;i.dataset.module=String(r.module);i.checked=!!(r.module?permissions[r.key]?.[op]:permissions.cases?.[r.key]?.[op]);td.append(i);tr.append(td)});table.append(tr)});holder.append(table)})}
$('#selectAll').onclick=()=>$('#permissionMatrix').querySelectorAll('input').forEach(i=>i.checked=true);$('#clearAll').onclick=()=>$('#permissionMatrix').querySelectorAll('input').forEach(i=>i.checked=false);
async function loadPermissions(){try{const r=await api('staffAccounts');$('#staffAccounts').replaceChildren();r.forEach(s=>{const b=make('button',s.displayName+' · '+s.email+(s.active?'':' (ปิดใช้งาน)'));b.onclick=()=>{const f=$('#permissionForm');f.elements.namedItem('email').value=s.email;f.elements.namedItem('displayName').value=s.displayName;f.elements.namedItem('active').checked=s.active;matrix(s.permissions)};$('#staffAccounts').append(b)});matrix()}catch(e){staffMessage(e.message)}}
$('#permissionForm').onsubmit=async e=>{e.preventDefault();const f=e.target,permissions={cases:{}};$('#permissionMatrix').querySelectorAll('input').forEach(i=>{const parent=i.dataset.module==='true'?permissions:permissions.cases;parent[i.dataset.key]??={};parent[i.dataset.key][i.dataset.op]=i.checked});try{await api('saveStaff',{email:f.elements.namedItem('email').value,displayName:f.elements.namedItem('displayName').value,active:f.elements.namedItem('active').checked,permissions});notice('บันทึกสิทธิ์แล้ว');await loadPermissions()}catch(x){notice(x.message)}};
async function loadSiteSettings(){try{const r=await api('siteSettings');$('#settingsForm').elements.namedItem('contact').value=r.contact||'';$('#settingsForm').elements.namedItem('privacyText').value=r.privacyText||''}catch(e){staffMessage(e.message)}}$('#settingsForm').onsubmit=async e=>{e.preventDefault();try{await api('saveSiteSettings',{contact:e.target.elements.namedItem('contact').value,privacyText:e.target.elements.namedItem('privacyText').value});notice('บันทึกแล้ว')}catch(x){notice(x.message)}};

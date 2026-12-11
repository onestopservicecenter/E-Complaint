# ตั้งสิทธิ์และเปิดให้ประชาชนเข้าสู่ระบบ

## สถานะ

โค้ดใน GitHub ไม่ได้เปลี่ยน Apps Script ที่ deploy แล้ว และไม่ได้เปลี่ยนสถานะ OAuth ใน Google Cloud อัตโนมัติ ต้องทำขั้นตอนด้านล่างก่อนยืนยันว่าเปิดใช้งานจริงสำเร็จ

| บทบาท | บัญชี |
|---|---|
| แอดมินทั้งหมด | thanaporn.map@thaimooc.ac.th |
| เจ้าหน้าที่ | ossc73@gmail.com |
| เจ้าหน้าที่ | kbs.npt170@gmail.com |
| ประชาชน | บัญชี Google ที่ยืนยันอีเมลแล้ว ไม่ต้องเพิ่มรายชื่อทีละคน |

## 1. ตั้งสิทธิ์หลังบ้าน

ใช้โครงการ Apps Script ที่ตรงกับ `config.js.webAppUrl` และโค้ด `backend/Code.gs` ชุด V2 (ไม่ใช่โครงการต้นแบบใน `intake/`)

1. สำรองโค้ดและ Script Properties ปัจจุบัน จากนั้นนำ `backend/Code.gs` ฉบับใหม่ไปแทนในโครงการเดิม โดยคง `Bridge.html`, manifest และข้อมูลเดิม
2. หากยังไม่เคยติดตั้ง V2 ให้รัน `initializeV2` ก่อน หากติดตั้งแล้วไม่ต้องติดตั้งใหม่
3. ใน Apps Script editor รัน `configureProductionAccess` ด้วยบัญชีแอดมินปัจจุบัน หรือ `thanaporn.map@thaimooc.ac.th` ที่มีสิทธิ์แก้โครงการอยู่แล้ว ฟังก์ชันนี้เรียกจากเว็บไม่ได้
4. ฟังก์ชันจะกำหนดแอดมินหลักตามตาราง และเพิ่มเจ้าหน้าที่สองบัญชีหากยังไม่มี โดยให้ดูคำร้อง อัปโหลด เพิ่มลิงก์ ตอบกลับ/แก้สถานะ และจัดการเนื้อหาได้ ไม่ให้ลบหรือจัดสิทธิ์ผู้ใช้ แอดมินปรับสิทธิ์ต่อผ่านหน้าเจ้าหน้าที่ได้
5. บัญชีเจ้าหน้าที่ที่มีอยู่แล้วจะคงสิทธิ์/สถานะปิดใช้งานเดิม การรันซ้ำไม่สร้างบัญชีซ้ำ ไม่เปลี่ยนโฟลเดอร์หรือเจ้าของไฟล์ และไม่ลบข้อมูลเดิม ตรวจสิทธิ์ทั้งสองบัญชีในหน้าแอดมินอีกครั้ง

แอดมินเว็บไซต์กับบัญชีเจ้าของ deployment เป็นคนละหน้าที่ได้ การตั้งค่านี้ไม่โอนกรรมสิทธิ์ Google Drive/Sheets/Apps Script ให้ใคร

## 2. เปิด Google OAuth ให้ประชาชนทั่วไป

ใน Google Cloud Project ที่เป็นเจ้าของ OAuth Client ID ใน `config.js`:

1. Google Auth Platform → Audience: เลือก **External** เพื่อรองรับประชาชนนอกหน่วยงาน
2. เปลี่ยน Publishing status จาก Testing เป็น **In production** ผ่าน Publish app ตามที่ Console แสดง ผู้ใช้ทั่วไปจึงไม่ต้องถูกเพิ่มเป็น Test users ทั้งนี้ข้อกำหนดการตรวจสอบและนโยบายองค์กรยังมีผล
3. Branding: กรอกชื่อแอป อีเมลสนับสนุน ช่องทางติดต่อ Homepage และ Privacy policy ของหน่วยงานตามที่ Google ขอ ใช้โดเมนที่หน่วยงานยืนยันความเป็นเจ้าของได้
4. Data Access ของการเข้าสู่ระบบประชาชน ใช้เฉพาะ `openid email profile` ไม่ขอสิทธิ์ Drive/Sheets ของประชาชน
5. OAuth Client ต้องเป็น Web application และ Authorized JavaScript origins เป็น `https://onestopservicecenter.github.io` (ไม่มี `/E-Complaint/`)

การเข้าสู่ระบบด้วย Google รองรับ Gmail และอีเมลอื่นที่ผูกบัญชี Google แล้ว ไม่ใช่อีเมลทุกผู้ให้บริการที่ยังไม่มีบัญชี Google

## 3. เปิดวิธีเข้าสู่ระบบ Production

หน้าเว็บปัจจุบันยังตั้ง `googleLoginMode: 'id-token'` อยู่ โค้ดระบุว่าวิธีนี้ใช้ทดสอบและตรวจด้วย tokeninfo จึงยังไม่เปลี่ยนค่าหน้าเว็บก่อนตั้งหลังบ้านครบ เพื่อหลีกเลี่ยงทำให้การเข้าสู่ระบบเดิมหยุดทำงาน

ใช้ Authorization Code flow ที่มีอยู่แล้วใน `app.js` และ `backend/Code.gs` สำหรับเปิดใช้งานจริง:

1. Script Properties: ตั้ง `SITE_ORIGIN = https://onestopservicecenter.github.io`, `GOOGLE_CLIENT_ID` ให้ตรงกับ `config.js.googleClientId` และ `GOOGLE_CLIENT_SECRET` ของ client เดียวกัน เก็บ Secret ใน Script Properties เท่านั้น
2. Popup code flow แลก code ด้วย `redirect_uri` เป็น origin เดียวกัน ให้ตั้ง Authorized redirect URIs ตามข้อกำหนดของ client/Console ให้ตรง origin นี้
3. Deploy → Manage deployments → Edit → New version โดย Execute as เป็นเจ้าของระบบ และ access รองรับ Anyone ตามนโยบายองค์กร คง URL `/exec` เดิม
4. เมื่อหลังบ้านและ OAuth พร้อมแล้ว เปลี่ยน `config.js.googleLoginMode` เป็น `'code'` บน GitHub
5. เปิดหน้าเว็บใหม่ เข้าด้วยแอดมินและเจ้าหน้าที่ทั้งสองบัญชี จากนั้นทดสอบบัญชีประชาชนที่ไม่อยู่ใน Test users อย่างน้อยสองบัญชี ผู้ร้องแต่ละบัญชีต้องเห็นเฉพาะเรื่องของตน รวมถึงเอกสารตอบกลับและลิงก์ QR

อย่าใส่ Client Secret หรือข้อมูลคำร้องใน GitHub และอย่าเปิดแชร์โฟลเดอร์หลักฐานเป็นสาธารณะ

## ตรวจสอบโค้ด

`node tests/production-access.test.cjs` ทดสอบสิทธิ์ตามรายชื่อ บัญชีประชาชนใหม่ การปฏิเสธอีเมลไม่ยืนยัน การตั้งค่าจาก editor การรันซ้ำ และคำขอเข้าสู่ระบบใช้ครั้งเดียว เป็นบริการ Google จำลอง ต้องทดสอบ Google OAuth/Drive จริงหลัง deploy ด้วย

## อ้างอิง

- https://developers.google.com/identity/oauth2/web/guides/use-code-model
- https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance
- https://developers.google.com/apps-script/guides/web

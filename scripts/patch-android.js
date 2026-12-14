const fs = require('fs');
const path = require('path');
const manifest = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
if (!fs.existsSync(manifest)) throw new Error('AndroidManifest.xml not found. Run cap add android first.');
let xml = fs.readFileSync(manifest, 'utf8');
for (const permissionName of ['android.permission.SCHEDULE_EXACT_ALARM', 'android.permission.RECEIVE_BOOT_COMPLETED']) {
  if (!xml.includes(permissionName)) {
    const permission = `<uses-permission android:name="${permissionName}" />`;
    xml = xml.replace(/<manifest([^>]*)>/, match => `${match}\n    ${permission}`);
  }
}
fs.writeFileSync(manifest, xml);
console.log('Added exact-alarm and boot-receiver permissions.');

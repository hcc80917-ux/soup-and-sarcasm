from pathlib import Path
import re,base64,hashlib,sys
root=Path(sys.argv[2])
(root/'media').mkdir(parents=True,exist_ok=True)
source=Path(sys.argv[1]).read_bytes()
media={}
def replace(m):
 uri=m.group(0)
 ext=m[1].decode().replace('jpeg','jpg')
 raw=base64.b64decode(m[2],validate=True)
 name=hashlib.sha256(raw).hexdigest()[:24]+'.'+ext
 (root/'media'/name).write_bytes(raw)
 media[name]=uri
 return b'./media/'+name.encode()
packed=re.sub(rb'data:image/(png|webp|jpeg|gif);base64,([A-Za-z0-9+/=]+)',replace,source)
unpacked=re.sub(rb'\./media/([a-f0-9]{24}\.(?:png|webp|jpg|gif))',lambda m:media[m[1].decode()],packed)
assert unpacked==source
back=b'<aside style="position:sticky;top:0;z-index:2000;padding:8px 12px;background:#261d32;text-align:center"><a style="color:#ffe0aa;font:700 15px system-ui;text-decoration:none" href="../">\xe5\x9b\x9e\xe6\x96\xb0\xe7\x89\x88\xe6\x8e\xa2\xe9\x9a\xaa\xe5\x9c\xb0\xe5\x9c\x96</a></aside>'
# Insert a navigation strip after the legacy header. The game DOM and event IDs stay intact.
pattern=rb'</header>'
assert re.search(pattern,packed)
packed=re.sub(pattern,lambda m:m[0]+back,packed,count=1)
(root/'index.html').write_bytes(packed)
print(f'{len(media)} exact image files, original HTML reversible, {len(packed)} bytes')

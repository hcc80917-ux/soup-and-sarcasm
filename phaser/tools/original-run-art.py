"""Use the original map character poses for movement and race scenes."""
import re
import sys
from pathlib import Path

path = Path(sys.argv[1])
source = path.read_text()
start = source.index("(()=>{const frames=[[[")
source = source[:start] + source[start:].replace(
    "(()=>{const frames=", "const characterStride = ", 1
).replace("]], originals=", "]]; (()=>{const frames=characterStride, originals=", 1)
start = source.index('const seq=window.approved61?.[run?')
end = source.index("if(e.getAttribute('src')", start)
source = source[:start] + """const poses=frames[k[0]][k[1]];
const phase=Math.floor(t/(run?110:150))%poses.length;
const u=moving?poses[phase]:originals[k[0]][k[1]];
""" + source[end:]
source, count = re.subn(r"(function play65\(im,kind,role,once=false\)\{)const f=.*?;let start",
                        r"\1const f=kind==='run'?characterStride[role][2]:motion65[kind][role];let start",
                        source, count=1)
assert count == 1

# Separate the two lanes at the start, even when progress is identical.
style = """<style>
.runTrack65 #runner0,.runTrack65 #runner1 {width:11%;height:21%;transform:none}
.runTrack65 #runner0 {top:53%!important}
.runTrack65 #runner1 {top:76%!important}
.finish65 img {width:12%;height:21%;object-fit:contain;bottom:28%}
.finish65 img+img {bottom:4%}
</style>"""
path.write_text(source + style)

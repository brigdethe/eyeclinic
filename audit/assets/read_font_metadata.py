"""Read OpenType name-table license metadata with system FreeType, without executing font data."""
from pathlib import Path
import ctypes,ctypes.util,json
class Name(ctypes.Structure):
 _fields_=[('platform_id',ctypes.c_ushort),('encoding_id',ctypes.c_ushort),('language_id',ctypes.c_ushort),('name_id',ctypes.c_ushort),('string',ctypes.POINTER(ctypes.c_ubyte)),('string_len',ctypes.c_uint)]
f=ctypes.CDLL(ctypes.util.find_library('freetype'))
f.FT_Init_FreeType.argtypes=[ctypes.POINTER(ctypes.c_void_p)]
f.FT_New_Face.argtypes=[ctypes.c_void_p,ctypes.c_char_p,ctypes.c_long,ctypes.POINTER(ctypes.c_void_p)]
f.FT_Get_Sfnt_Name_Count.argtypes=[ctypes.c_void_p];f.FT_Get_Sfnt_Name_Count.restype=ctypes.c_uint
f.FT_Get_Sfnt_Name.argtypes=[ctypes.c_void_p,ctypes.c_uint,ctypes.POINTER(Name)]
l=ctypes.c_void_p(); assert f.FT_Init_FreeType(ctypes.byref(l))==0
rows=[]
for p in sorted((Path(__file__).parent/'evidence/samples').glob('*.woff2')):
 face=ctypes.c_void_p();assert f.FT_New_Face(l,str(p).encode(),0,ctypes.byref(face))==0
 names=[]
 for i in range(f.FT_Get_Sfnt_Name_Count(face)):
  n=Name(); assert f.FT_Get_Sfnt_Name(face,i,ctypes.byref(n))==0
  if n.name_id not in [0,1,2,5,8,9,11,12,13,14]:continue
  b=ctypes.string_at(n.string,n.string_len)
  value=b.decode('utf-16-be' if n.platform_id in [0,3] else 'mac_roman',errors='replace')
  names.append({'name_id':n.name_id,'platform_id':n.platform_id,'encoding_id':n.encoding_id,'language_id':n.language_id,'value':value})
 rows.append({'file':str(p),'names':names})
(Path(__file__).parent/'font-name-metadata.json').write_text(json.dumps(rows,indent=2))
print(json.dumps(rows,indent=2))

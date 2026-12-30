import {defineConfig} from 'vite';
import {readFileSync} from 'node:fs';
const runtime=JSON.parse(readFileSync(new URL('./runtime-url.json',import.meta.url))).url;
export default defineConfig({
  publicDir:false,
  plugins:[{name:'reuse-emitted-react',resolveId(id){if(id==='@morrow/emitted-react')return{id:runtime,external:true}}}],
  build:{outDir:'authoring-dist',emptyOutDir:true,lib:{entry:'authoring/.compiled/index.js',formats:['es'],fileName:()=> 'index.js'},minify:false}
});

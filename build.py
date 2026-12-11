import os
d=os.path.dirname(os.path.abspath(__file__))+'/'
src=''.join(open(d+'src/'+f).read()+'\n' for f in ['engine.js','brain.js','neuron.js','body.js','brainscene.js','scenes2.js','sims2d.js','scenes3.js','slice.js','stickers.js','info.js','ink.js','deck.js'])
t=open(d+'template.html').read().replace('{{SCRIPT}}',src)
os.makedirs(d+'out',exist_ok=True)
open(d+'out/index.html','w').write(t)
import shutil; shutil.copy(d+'img/cortex.jpg',d+'out/cortex.jpg')
print(len(t))

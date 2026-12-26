import kokoro_onnx, soundfile as sf, numpy as np
k=kokoro_onnx.Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin')
L={'1':("Forgot the motor, again?",1.08),'2':("Zen Power won't.",1.0),'3':("Tank low? Motor on.",1.12),'4':("Tank full? Motor off.",1.12),'5':("No water? Bad voltage? Motor's safe.",1.18),'6':("Zen Power, by Zennar Solutions.",1.1)}
for v in ['af_heart','am_michael']:
  for n,(t,s) in L.items():
    a,sr=k.create(t,voice=v,speed=s,lang='en-us')
    i=np.where(abs(a)>.012)[0]; a=a[max(0,i[0]-300):i[-1]+1500]
    sf.write(f'{v}_{n}.wav',a,sr)
    # speech islands (for word timing)
    e=np.array([abs(a[j:j+480]).max() for j in range(0,len(a),480)])>.03
    isl=[];st=None
    for j,x in enumerate(e):
      if x and st is None: st=j
      if not x and st is not None:
        isl.append((round(st*.02,2),round(j*.02,2)));st=None
    print(v,n,round(len(a)/sr,2),k.tokenizer.phonemize(t,'en-us'),isl)

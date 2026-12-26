import numpy as np, soundfile as sf, subprocess, sys
from scipy.signal import butter,sosfilt,resample_poly
SR=48000;N=SR*10;R=np.random.default_rng(3);S='/root/.claude/plugins/cache/hyperframes/hyperframes/0.10.74/media-use/audio/assets/sfx/'
CL=dict(rew=1.6,click=2.42,low=3.0,on=3.58,tank=4.3,full=5.05,dry=5.78,volt=6.4,safe=7.18,end=7.85)
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def put(b,x,t,g=1.):
    i=int(t*SR); x=x[max(0,-i):]; i=max(0,i); n=min(len(x),N-i); b[i:i+n]+=g*x[:n]
def sfx(n):
    raw=subprocess.run(['ffmpeg','-v','error','-i',S+n+'.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    x=np.frombuffer(raw,'f4').astype(float); return x/abs(x).max()
def onset(x): return np.argmax(abs(x)>.35)/SR
t=np.arange(N)/SR
vo=np.zeros(N);fx=np.zeros(N);mu=np.zeros(N)
at={1:.12,2:1.86,3:2.98,4:4.36,5:5.78,6:7.88}
for k,v in at.items():
    x,sr=sf.read(f'voice/af_heart_{k}.wav'); x=resample_poly(x,2,1); x=x/np.sqrt(np.mean(x[abs(x)>.02]**2))*.14; put(vo,x,v)
# rushing water, then the same water sucked backwards
w=bp(R.normal(size=N),350,6500)*(1+.35*bp(R.normal(size=N),.5,7,1)*6); w/=abs(w).max()
env=np.interp(t,[0,.05,1.58,1.62,2.3,2.36,10],[0.6,1,1,.35,1.1,0,0]); fx+=w*env*.3
# pump
h=sum(np.sin(2*np.pi*f*t+p)*a for f,a,p in[(100,.5,0),(200,.6,1),(300,.35,2),(600,.12,.5)])*(1+.25*np.sin(2*np.pi*24*t)); h+=.5*bp(R.normal(size=N),500,1800)
fx+=h*.035*np.interp(t,[0,3.56,3.7,5.05,5.3,5.78,5.8,6.05,6.12,6.4,6.42,6.8,6.86,10],[0,0,1,1,0,0,.8,.8,0,0,.8,.8,0,0])
fill=bp(R.normal(size=N),300,2500);fill/=abs(fill).max();fx+=fill*.12*np.interp(t,[0,4.2,4.4,5.0,5.12,10],[0,0,1,1,0,0])
def hit(n,when,g,cut=None):
    x=sfx(n); x=x[:int(cut*SR)] if cut else x; 
    if cut: x=x*np.linspace(1,0,len(x))**.5
    put(fx,x,when-onset(x)+1/30,g)
hit('click',CL['click'],.5);hit('impact-bass-1',CL['click'],.4,1.2)
hit('click-soft',CL['low'],.3);hit('click-soft',CL['on']-.1,.35)
hit('whoosh-short',CL['tank']-.15,.22);hit('click',CL['full'],.4)
hit('impact-bass-2',CL['dry']+.28,.22,.6);hit('glitch-1',CL['volt']+.26,.22,.35);hit('click',CL['volt']+.42,.45)
hit('whoosh',CL['end']-.05,.22);hit('impact-bass-1',CL['end'],.32,1.6)
# music bed: soft pulse, 120 bpm, starts on the switch click
B=.5;t0=CL['click'];ch=[[57,60,64,69],[53,57,60,65],[48,55,60,64],[55,59,62,67]];f=lambda m:440*2**((m-69)/12)
def pluck(m,d,a):
    n=int(d*SR);q=np.arange(n)/SR;return a*sum(np.sin(2*np.pi*f(m)*k*q)*np.exp(-q*(5+3*k))/k for k in(1,2,3,4))*np.minimum(1,q*300)
for i in range(11):
    c=ch[(i//4)%4] if i<11 else ch[0]; T=t0+i*B
    q=np.arange(int(.3*SR))/SR; put(mu,.5*np.sin(2*np.pi*(48*q+9*(1-np.exp(-q*28))))*np.exp(-q*13),T)
    put(mu,bp(R.normal(size=int(.06*SR)),5000,12000)*np.exp(-np.arange(int(.06*SR))/SR*70)*.18,T+B/2)
    for j in range(4): put(mu,pluck(c[(j*3+i)%4]+12,.5,.11),T+j*B/4)
    put(mu,pluck(c[0]-12,.5,.3),T)
T=t0+11*B
for m in(48,55,60,64,67,72): put(mu,pluck(m,2.1,.16),CL['end']+1/30)
mu*=np.interp(t,[0,9.3,10],[1,1,0])
# music ducks under the voice
e=sosfilt(butter(1,6,'low',fs=SR,output='sos'),abs(vo));duck=1/(1+np.clip(e/.05,0,1)*.9)
m=vo*1.35+fx*(.55+.45*duck)*.58+mu*.27*duck
m=np.tanh(m*1.1)/1.1; m[-int(.12*SR):]*=np.linspace(1,0,int(.12*SR)); sf.write('work/mix_raw.wav',np.stack([m,m],1),SR)
ref=20*np.log10(np.sqrt(np.mean((fx*(.55+.45*duck)*.58+mu*.27*duck)[vo!=0]**2))/np.sqrt(np.mean((vo*1.35)[vo!=0]**2)));print('bed relative to voice dB',round(ref,1))

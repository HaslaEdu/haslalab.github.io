import numpy as np,json
from pathlib import Path
D=np.array([6.485,4.967,4.493,5.715,4.419,2.940,3.884,3.252,1.464,.649,1.616,3.724,4.234,3.204,4.845,5.854,4.447,5.196,6.407,4.920])
E=np.deg2rad([.271,105.966,120.555,13.327,80.257,149.891,42.866,32.669,86.189,131.671,108.756,32.564,45.116,163.127,70.213,22.454,134.801,92.885,5.875,110.868])
s=np.array([-1,1,-1,-1,1,-1,-1,1,1,1,-1,-1,1,1,-1,1,1,-1,1,1]);th=np.arange(20)*2*np.pi/3
x=(1-D*np.cos(E))*np.cos(th)-s*D*np.sin(E)*np.sin(th)
y=(1-D*np.cos(E))*np.sin(th)+s*D*np.sin(E)*np.cos(th)
r=np.hypot(x,y);nu=np.unwrap(np.arctan2(y,x));A=np.column_stack([np.ones(20),x/r,y/r]);c=np.linalg.lstsq(A,1/r,rcond=None)[0];p=1/c[0];e=np.hypot(c[1],c[2])/c[0];a=p/(1-e*e);omega=np.arctan2(c[2],c[1]);f=nu-omega
Ee=2*np.arctan2(np.sqrt(1-e)*np.sin(f/2),np.sqrt(1+e)*np.cos(f/2));Ee=np.unwrap(Ee);M=Ee-e*np.sin(Ee);t=np.arange(20)*121.75;motion,intercept=np.polyfit(t,M,1);P=2*np.pi/motion
au=149597870700.;sec=86400.;G=6.67e-11;mu=4*np.pi**2*(a*au)**3/(P*sec)**2
out=dict(method='Fit a Sun-focused conic to twenty reconstructed planar positions. Fit unwrapped mean anomaly versus elapsed time without using Solar mass or Kepler third law to determine period.',semimajor_axis_au=float(a),eccentricity=float(e),period_days=float(P),solar_mass_kg=float(mu/G),perihelion_speed_km_per_s=float(np.sqrt(mu/(a*au)*(1+e)/(1-e))/1000),aphelion_speed_km_per_s=float(np.sqrt(mu/(a*au)*(1-e)/(1+e))/1000),number_7_speed_km_per_s=float(np.sqrt(mu*(2/(r[6]*au)-1/(a*au)))/1000),number_7_escape_speed_km_per_s=float(np.sqrt(2*mu/(r[6]*au))/1000),radial_fit_rms_au=float(np.sqrt(np.mean((1/(A@c)-r)**2))),mean_anomaly_fit_rms_rad=float(np.sqrt(np.mean((M-(motion*t+intercept))**2))))
Path(__file__).with_name('2016-comet-independent-fit.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))

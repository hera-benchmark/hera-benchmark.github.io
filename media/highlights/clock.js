// The same household time drives the film readouts and the gallery's mobile text.
// Hold the previous second until the next whole household second has elapsed.
function remainingTime(points, deadline, filmTime) {
  const i = points.findLastIndex(([at])=>at<=filmTime);
  const [a,start] = points[Math.max(0,i)];
  const [b,end] = points[i+1] || [a+1,start];
  const elapsed = start + (i<0 ? 0 : (filmTime-a)*(end-start)/(b-a));
  const left = Math.max(0, deadline - Math.floor(elapsed+1e-8));
  return [Math.floor(left/60),left%60].map(x=>String(x).padStart(2,'0')).join(':');
}
if (typeof module !== 'undefined') module.exports = remainingTime;

const present = value => value != null && String(value).trim() !== "";
export const positiveWhole = value => present(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0;
export const validLoad = (value, optional=false) => !present(value) ? optional : Number.isFinite(Number(value)) && Number(value) >= 0;

// Apply the same rules to the add and edit forms, not just the save button.
export function validWorkoutSet({weight, reps, seconds, set=1, timed=false, bodyweight=false, drops=[]}) {
  return positiveWhole(set) && validLoad(weight,timed||bodyweight)
    && (timed ? positiveWhole(seconds) : positiveWhole(reps))
    && (timed || drops.every(drop=>validLoad(drop.weight)&&positiveWhole(drop.reps)));
}

export function timedRecordSummary(entries) {
  const holds=entries.filter(e=>!e.quick&&e.effort!=="Warm-up"&&positiveWhole(e.seconds));
  if(!holds.length)return null;
  return {
    bestSeconds:Math.max(...holds.map(e=>Number(e.seconds))),
    maxLoad:Math.max(...holds.map(e=>Number(e.weight)||0)),
    bestLoadTime:Math.max(...holds.map(e=>(Number(e.weight)||0)*Number(e.seconds))),
    best:holds.reduce((a,b)=>Number(b.seconds)>Number(a.seconds)?b:a),
  };
}

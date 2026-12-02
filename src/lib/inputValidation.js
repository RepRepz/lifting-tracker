const filled=value=>value!=null&&String(value).trim()!=="";
export const positiveNumber=value=>filled(value)&&Number.isFinite(Number(value))&&Number(value)>0;
export const nonnegativeNumber=(value,optional=false)=>!filled(value)?optional:Number.isFinite(Number(value))&&Number(value)>=0;
export function validNutrition(food,{goals=false}={}) {
  return (!('name' in food)||!!food.name?.trim())
    && (goals?positiveNumber(food.kcal):nonnegativeNumber(food.kcal))
    && ['protein','carb','fat'].every(key=>nonnegativeNumber(food[key],true))
    && (!filled(food.grams)||positiveNumber(food.grams));
}
export function validCardioInput({activity,type,duration,steps,calories,intensity}) {
  if(!activity)return false;
  if(type==='Steps')return Number.isSafeInteger(Number(steps))&&positiveNumber(steps)&&nonnegativeNumber(duration,true);
  return positiveNumber(duration)&&(type==='Machine'?nonnegativeNumber(calories,true):['Light','Moderate','Vigorous','Max Effort'].includes(intensity));
}

// Only the function's human-readable error is surfaced, never headers or tokens.
export async function functionErrorMessage(error) {
  let message=error?.message||"Service temporarily unavailable. Please try again.";
  try {
    const response=error?.context;
    const body=await (response?.clone?response.clone():response)?.json?.();
    const detail=typeof body?.error==='string'?body.error:body?.error?.message;
    if(typeof detail==='string'&&detail.trim())message=detail.slice(0,500);
  }catch { /* non-JSON/network responses keep the safe default */ }
  if(/invalid_grant|token.*(?:expired|revoked)|Google access expired/i.test(message))return "Your Google/Fitbit authorization expired or was revoked. Reconnect Google/Fitbit under Manage health connection.";
  return message;
}

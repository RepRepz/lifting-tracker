export function csvEsc(value) {
  let text=value==null?'':String(value);
  // Spreadsheet formula injection can occur even in a quoted CSV field.
  if(typeof value==='string'&&/^[\s]*[=+@-]/.test(text))text="'"+text;
  return /[",\r\n]/.test(text)?'"'+text.replace(/"/g,'""')+'"':text;
}

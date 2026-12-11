// Vue, as a component's script uses it outside its template: a value kept
// as it is (no reactivity here to keep it from).
export const markRaw = (value) => value;

// Shared exact row/version dispatch for the Clock review lineage, not authorization.
export const fragmentRows=Object.freeze(['M2_INSPECT','M2_CLAIM','M2_ACTIVATE']);
export const drillRow='TRAIN_CONTACT_BIAS';
export const m2Rows=Object.freeze([...fragmentRows,drillRow]);
export const m2Duration=row=>row===drillRow?60000:fragmentRows.includes(row)?5000:null;
export const clockContentVersion=row=>row===drillRow?'m2-contact-drill-review-v1':fragmentRows.includes(row)?'m2-awakening-review-v1':'m1a-demo-v1';

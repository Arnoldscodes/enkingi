/** Festive branding shows until this moment (Kigali time), then the normal logo returns by itself. */
export const FESTIVE_UNTIL = Date.parse("2027-01-11T00:00:00+02:00");

export const isFestive = () => Date.now() < FESTIVE_UNTIL;

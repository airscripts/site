/** The address backwards, so that no program finds it in the files of the site. */
const BACKWARDS = "ti.tpircsria@ocsecnarf";

export const mailAddress = () => [...BACKWARDS].reverse().join("");

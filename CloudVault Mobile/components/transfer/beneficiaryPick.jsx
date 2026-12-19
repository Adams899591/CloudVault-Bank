/*
  Passes the chosen beneficiary from the Beneficiaries screen back to the Transfer tab.
  The screen calls pickBeneficiary(b) and goes back; the Transfer tab calls takePickedBeneficiary()
  when it shows again (it returns the beneficiary once, then forgets it).
*/
let picked = null;

export const pickBeneficiary = (beneficiary) => {
  picked = beneficiary;
};

export const takePickedBeneficiary = () => {
  const b = picked;
  picked = null;
  return b;
};
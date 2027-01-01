/** FDI two-digit notation. Rows run from the patient's right to left, as a dentist sees them. */
export const adult = { upper: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28], lower: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38] };
export const child = { upper: [55, 54, 53, 52, 51, 61, 62, 63, 64, 65], lower: [85, 84, 83, 82, 81, 71, 72, 73, 74, 75] };
export const toothSet = new Set([...adult.upper, ...adult.lower, ...child.upper, ...child.lower]);
export const conditions: Record<string, string> = { healthy: "Healthy", caries: "Caries", filled: "Filled", fracture: "Fracture", root_canal: "Root canal treated", crown: "Crowned", bridge: "Part of a bridge", implant: "Implant", missing: "Missing", impacted: "Impacted", mobile: "Mobile", periapical: "Periapical lesion", periodontal: "Gum disease", discoloured: "Discoloured", other: "Other (see note)" };
export const procedures = ["Examination", "Filling", "Root canal treatment", "Crown", "Bridge", "Implant placement", "Implant restoration", "Extraction", "Scaling", "Restoration", "Veneer", "Pulp therapy", "Sealant", "Other (see note)"];
export const statuses: Record<string, string> = { observed: "Observed", planned: "Planned", in_progress: "In progress", completed: "Completed" };
const Q = ["", "upper right", "upper left", "lower left", "lower right", "upper right", "upper left", "lower left", "lower right"];
const A = ["", "central incisor", "lateral incisor", "canine", "first premolar", "second premolar", "first molar", "second molar", "third molar"], C = ["", "central incisor", "lateral incisor", "canine", "first molar", "second molar"];
export const isChild = (t: number) => t > 50;
export const toothName = (t: number) => `${Q[Math.floor(t / 10)]} ${(isChild(t) ? C : A)[t % 10]}${isChild(t) ? " (baby tooth)" : ""}`;
export const isMolar = (t: number) => (isChild(t) ? t % 10 >= 4 : t % 10 >= 6), isPremolar = (t: number) => !isChild(t) && [4, 5].includes(t % 10);
export const isUpper = (t: number) => [1, 2, 5, 6].includes(Math.floor(t / 10));
export const surfacesFor = (t: number): [string, string][] => [["M", "Mesial"], isMolar(t) || isPremolar(t) ? ["O", "Occlusal"] : ["I", "Incisal"], ["D", "Distal"], ["B", "Buccal"], ["L", "Lingual"]];

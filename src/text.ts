/** A number with its word, like "1 day" or "3 days". */
export const count = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`;

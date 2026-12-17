/** Fills {name} and {ref} in a message template. Unknown placeholders are left visible so staff notice them. */
export const fillTemplate = (body: string, v: { name: string; ref: string }) => body.replace(/\{(name|ref)\}/g, (_, k: "name" | "ref") => v[k]);

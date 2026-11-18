export function format(template, vars) {
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in vars ? vars[key] : match));
}

export function plural(lang, n, forms) {
  return new Intl.PluralRules(lang).select(n) === 'one' ? forms.one : forms.other;
}

const c=n=>`rgb(var(--${n}) / <alpha-value>)`;
module.exports = {content:['./index.html','./src/**/*.{ts,tsx}'],darkMode:'class',
theme:{extend:{colors:{bg:c('bg'),panel:c('panel'),fg:c('fg'),mut:c('mut'),line:c('line')},fontFamily:{display:['Sora','sans-serif'],sans:['"DM Sans"','system-ui','sans-serif']}}},
plugins:[require('@tailwindcss/typography')]}

#!/bin/zsh
# closes the browser space "mill cab"
ego-browser nodejs <<'JS' 2>&1 | tail -2
if ((await listTaskSpaces()).some(s => s.name === 'mill cab')) { const t = await useTaskSpace('mill cab'); await t.finish({ keep: [] }); console.log('closed'); } else console.log('was closed');
JS

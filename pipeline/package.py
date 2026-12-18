"""Bundle the offline atlas, the static site and its editable source tree."""
import base64
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'web'
STANDALONE = ROOT / 'RusCiv.html'
MODULE = '<script type="module" src="js/app.js"></script>'
STYLESHEET = '<link rel="stylesheet" href="style.css">'


def bundle():
    """Inline local named imports once, in dependency order."""
    scripts = []
    done = {}
    pending = set()

    def include(file):
        file = file.resolve()
        if file in done:
            return done[file]
        if file in pending or not file.is_relative_to(WEB.resolve()):
            raise ValueError(f'Некорректная зависимость {file}')
        pending.add(file)
        source = file.read_text(encoding='utf-8')

        def dep(m):
            name = include(file.parent / m[2])
            return 'const {' + m[1] + '}=' + name + ';'

        source = re.sub(r'''^import\s*\{([^}]+)\}\s*from\s*['"](.+?)['"];''', dep, source, flags=re.M)
        names = re.findall(r'^export (?:function|class|const|let) (\w+)', source, re.M)
        source = re.sub(r'^export ', '', source, flags=re.M)
        if re.search(r'^\s*(import|export)\s+', source, re.M):
            raise ValueError(f'Неподдерживаемый импорт или экспорт в {file}')
        name = 'module' + str(len(done))
        fn = 'async ' if file.name == 'app.js' else ''
        scripts.append(f'const {name}=({fn}()=>{{\n{source}\nreturn {{{",".join(names)}}};\n}})();')
        pending.remove(file)
        done[file] = name
        return name

    include(WEB / 'js/app.js')
    page = (WEB / 'index.html').read_text(encoding='utf-8')
    if MODULE not in page or STYLESHEET not in page:
        raise ValueError('Проверьте ссылки на главные JS и CSS в index.html')
    svg = base64.b64encode((WEB / 'emblem.svg').read_bytes()).decode('ascii')
    page = page.replace('emblem.svg', 'data:image/svg+xml;base64,' + svg)
    page = page.replace(STYLESHEET, '<style>\n' + (WEB / 'style.css').read_text(encoding='utf-8') + '\n</style>')
    data = (WEB / 'data/atlas.json').read_text(encoding='utf-8')
    script = 'globalThis.RUSCIV_DATA=' + data + ';\n' + '\n'.join(scripts)
    script = re.sub('</script', lambda _: r'<\/script', script, flags=re.I)
    page = page.replace(MODULE, '<script type="module">\n' + script + '\n</script>')
    page = page.replace('<html lang="ru">', '<html lang="ru">\n<!--\n' +
                        (ROOT / 'LICENSE').read_text(encoding='utf-8') + '\n-->')
    STANDALONE.write_text(page, encoding='utf-8', newline='\n')


def files(folder, suffixes):
    return [p for p in (ROOT / folder).rglob('*') if p.is_file() and not p.is_symlink()
            and p.suffix in suffixes and not any(s.startswith('.') for s in p.relative_to(ROOT).parts)]


def archive(name, entries):
    """Fixed order, timestamps and file modes keep consecutive builds identical."""
    with zipfile.ZipFile(ROOT / name, 'w') as z:
        for path, file in sorted(entries.items()):
            info = zipfile.ZipInfo(path, date_time=(2026, 12, 14, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, file.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)


def main():
    bundle()
    web = files('web', {'.html', '.css', '.js', '.svg', '.json'})
    site = {p.relative_to(WEB).as_posix():p for p in web}
    site['LICENSE'] = ROOT / 'LICENSE'
    site['DATA.md'] = ROOT / 'docs/DATA.md'
    archive('rusciv.zip', site)
    source = (web + files('pipeline', {'.py', '.json', '.csv'}) +
              files('tests', {'.py', '.js', '.mjs', '.html'}) + files('docs', {'.md', '.jpg'}) +
              [ROOT / 'LICENSE', ROOT / 'README.md', ROOT / 'REPORT.md', STANDALONE])
    archive('rusciv-source.zip', {'rusciv/' + p.relative_to(ROOT).as_posix():p for p in source})
    for path in (STANDALONE, ROOT / 'rusciv.zip', ROOT / 'rusciv-source.zip'):
        print(path.name, path.stat().st_size, 'байт')


if __name__ == '__main__':
    main()

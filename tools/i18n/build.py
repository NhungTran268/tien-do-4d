# Ghép danh sách câu tiếng Việt (keys.json) với bản dịch (<mã>.txt: "số thứ tự<TAB>bản dịch") thành src/i18n/<mã>.json
# Dòng "@khoá<TAB>bản dịch" thêm khoá ngoài danh sách; "@prefix:khoá<TAB>bản dịch" là tiền tố.
import json, sys, os, glob
here = os.path.dirname(os.path.abspath(__file__))
keys = json.load(open(os.path.join(here, 'keys.json')))
os.makedirs(os.path.join(here, '../../src/i18n'), exist_ok=True)
for f in sorted(glob.glob(os.path.join(here, '*.txt'))):
    lang = os.path.basename(f)[:-4]
    out, pre = {}, {}
    for ln in open(f, encoding='utf-8'):
        ln = ln.rstrip('\n')
        if not ln.strip() or '\t' not in ln: continue
        k, v = ln.split('\t', 1)
        if k.startswith('@prefix:'): pre[k[8:].replace('\\s', ' ')] = v.replace('\\s', ' ')
        elif k.startswith('@'): out[k[1:]] = v
        else: out[keys[int(k)]] = v
    if pre: out['@prefix'] = pre
    json.dump(out, open(os.path.join(here, f'../../src/i18n/{lang}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
    print(lang, len(out))

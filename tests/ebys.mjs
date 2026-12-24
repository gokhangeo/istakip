import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const html = readFileSync(new URL('../index.html', import.meta.url),'utf8');
function extract(name, next) {
    const start = html.indexOf('const '+name+' =');
    return Function(html.slice(start,html.indexOf('const '+next+' =',start))+'; return '+name)();
}
const bounds = extract('monthBounds','[monthAgo, todayLocal]');
for (const [year, month, day, expected] of [[2024,2,31,29],[2025,2,31,28],[2026,0,1,1]]) {
    const [cut, today] = bounds(new Date(year,month,day,18));
    assert.equal(+cut,+new Date(year,month-1,expected));
    assert.equal(+today,+new Date(year,month,day));
}
const axis = extract('ebysAxis','ebysChartHeight');
const datasets = [[2024,0,0,1],[2025,63,10,0],[2026,389,32,0]].map(([label,...data])=>({label,data}));
const tick = axis(datasets).ticks.callback.bind({chart:{isDatasetVisible:()=>true},getLabelForValue:()=> 'Test'});
assert.deepEqual(tick(0),['Test (452)','2025: 63   2026: 389']);
assert.deepEqual(tick(1),['Test (42)','2025: 10   2026: 32']);
assert.deepEqual(tick(2),['Test (1)','2024: 1']);

const chartTitle = Function('filteredEbysData','getEbysHeader','getEbysDistrict','useMemo',
    html.slice(html.indexOf('const ebysReportTitle ='),html.indexOf('const chartPeriod =')) + 'return chartTitle;');
const titleFor = rows => chartTitle(rows, () => 'person', row => row.district, fn => fn());
const entry = {person:'Test', district:'Gülnar'};
assert.equal(titleFor([entry,entry]),'Gülnar - EBYS Bekleyen Evrak Dağılımı (Toplam 2)');
assert.equal(titleFor([entry,{person:'Test',district:'Anamur'},{district:'Mut'}]),'Anamur, Gülnar - EBYS Bekleyen Evrak Dağılımı (Toplam 2)');

const normalizeRows = Function(html.match(/const normalizeHeader = .*/)[0] + '\n' +
    html.slice(html.indexOf('const normalizeEbysRows ='), html.indexOf('const getEbysHeader =')) +
    'return normalizeEbysRows;')();
const waiting = 'İşlemde Bekleyen Kullanıcı';
const place = 'Geldiği Yer / Gönderildiği Yer';
const first = normalizeRows({headers:['Sayı','Tarih','Konu',place,'Personel'],
    rows:[{[place]:'A'}, {Personel:' Test A ',[place]:'B'}]});
const second = normalizeRows({headers:['Sayı','Tarih','Konu',waiting,place],
    rows:[{[waiting]:'Test B',[place]:'C'}]});
assert.deepEqual(first.concat(second).map(r=>[r[waiting],r[place]]),[['','A'],['Test A','B'],['Test B','C']]);
assert.equal(normalizeRows({headers:['Personel',waiting],rows:[{Personel:'A',[waiting]:'B'}]})[0][waiting],'B');
assert.throws(()=>normalizeRows({headers:['Konu'],rows:[{}]}),/Personel/);

const older = Function('today', html.slice(html.indexOf('const threeMonthsBefore ='),html.indexOf('const red = [185,28,28]')) + 'return isOlder2026;');
const checkDecember = older(new Date(2026,11,25,15));
assert.equal([null,new Date(2025,11,31),new Date(2026,0,1),new Date(2026,8,24),new Date(2026,8,25),new Date(2026,8,26)].filter(checkDecember).length,2);
assert.equal(older(new Date(2026,4,31))(new Date(2026,1,28)),false);
assert.equal(older(new Date(2027,0,31))(new Date(2026,9,30)),true);

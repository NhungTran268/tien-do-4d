// Xuất bảng dự toán ra Excel (.xlsx) có công thức: Thành tiền = Khối lượng × Đơn giá, cộng nhóm, dự phòng, VAT.
export async function toXlsx({ title, sources, est, contingency, vat, assume, info = [], cash = null }) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Skyline 4D';
  const ws = wb.addWorksheet('Dự toán', { views: [{ state: 'frozen', ySplit: 5 }], pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 } });
  ws.columns = [{ width: 6 }, { width: 52 }, { width: 10 }, { width: 14 }, { width: 16 }, { width: 18 }, { width: 70 }];
  const money = '#,##0', qty = '#,##0.00';
  ws.mergeCells('A1:G1');
  ws.getCell('A1').value = title;
  ws.getCell('A1').font = { bold: true, size: 16 };
  ws.mergeCells('A2:G2');
  ws.getCell('A2').value = sources;
  ws.mergeCells('A3:G3');
  ws.getCell('A3').value = (info.length ? info.map(([k, v]) => k + ': ' + v).join(' · ') + '. ' : '') + 'Khối lượng ước tính sơ bộ từ mô hình; đơn giá là số nhập vào, cần đối chiếu báo giá và định mức hiện hành.';
  ws.getCell('A3').alignment = { wrapText: true };
  ws.getRow(3).height = info.length ? 34 : 16;
  ws.getCell('A3').font = { italic: true, color: { argb: 'FF666666' } };
  const head = ws.getRow(5);
  head.values = ['STT', 'Hạng mục', 'Đơn vị', 'Khối lượng', 'Đơn giá (đ)', 'Thành tiền (đ)', 'Cách tính'];
  head.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  head.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF111111' } }; c.alignment = { vertical: 'middle', wrapText: true }; });
  let r = 6;
  const subtotalCells = [];
  est.groups.forEach((g, gi) => {
    const gr = ws.getRow(r);
    gr.values = [String.fromCharCode(65 + gi), g.name.toUpperCase()];
    gr.font = { bold: true };
    const gRow = r;
    r++;
    const first = r;
    g.rows.forEach((x, i) => {
      const row = ws.getRow(r);
      row.values = [i + 1, x.name, x.unit, x.qty, x.price, { formula: `D${r}*E${r}` }, x.note];
      row.getCell(4).numFmt = qty;
      row.getCell(5).numFmt = money;
      row.getCell(6).numFmt = money;
      row.getCell(7).alignment = { wrapText: true };
      row.getCell(7).font = { color: { argb: 'FF555555' }, size: 10 };
      r++;
    });
    ws.getCell(`F${gRow}`).value = { formula: `SUM(F${first}:F${r - 1})` };
    ws.getCell(`F${gRow}`).numFmt = money;
    ws.getCell(`F${gRow}`).font = { bold: true };
    subtotalCells.push(`F${gRow}`);
    ws.getRow(gRow).eachCell((c) => (c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F1F1' } }));
  });
  r++;
  const line = (label, formula, bold) => {
    const row = ws.getRow(r);
    row.getCell(2).value = label;
    row.getCell(6).value = { formula };
    row.getCell(6).numFmt = money;
    if (bold) row.font = { bold: true };
    return r++;
  };
  const dRow = line('Cộng chi phí trực tiếp', subtotalCells.join('+'), true);
  const pRow = r;
  ws.getCell(`B${r}`).value = 'Dự phòng (%)';
  ws.getCell(`E${r}`).value = contingency;
  ws.getCell(`F${r}`).value = { formula: `F${dRow}*E${r}/100` };
  ws.getCell(`F${r}`).numFmt = money;
  r++;
  const vRow = r;
  ws.getCell(`B${r}`).value = 'Thuế GTGT (%)';
  ws.getCell(`E${r}`).value = vat;
  ws.getCell(`F${r}`).value = { formula: `(F${dRow}+F${pRow})*E${r}/100` };
  ws.getCell(`F${r}`).numFmt = money;
  r++;
  const t = line('TỔNG DỰ TOÁN', `F${dRow}+F${pRow}+F${vRow}`, true);
  ws.getCell(`F${t}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFE3E8' } };
  for (const c of [`E${pRow}`, `E${vRow}`]) ws.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF6CC' } };

  if (cash && cash.months.length) {
    const wc = wb.addWorksheet('Dòng tiền');
    wc.columns = [{ width: 12 }, { width: 20 }, { width: 20 }, { width: 10 }];
    wc.addRow(['Tháng', 'Chi trong tháng (đ)', 'Luỹ kế (đ)', '%']).font = { bold: true };
    cash.months.forEach((m, i) => {
      const rr = i + 2;
      const row = wc.addRow([m.label, Math.round(m.amount), { formula: i ? `C${rr - 1}+B${rr}` : `B${rr}` }, { formula: `C${rr}/C${cash.months.length + 1}` }]);
      row.getCell(2).numFmt = money; row.getCell(3).numFmt = money; row.getCell(4).numFmt = '0%';
    });
    wc.addRow([]);
    wc.addRow(['Chia chi phí từng nhóm theo ngày công các công việc cùng nhóm của Tiến độ 4D; biện pháp thi công rải đều; dự phòng và thuế chia theo tỉ lệ.']);
  }
  const wa = wb.addWorksheet('Giả thiết');
  wa.columns = [{ width: 44 }, { width: 14 }];
  wa.addRow(['Giả thiết tính khối lượng', 'Giá trị']).font = { bold: true };
  for (const [k, v] of assume) wa.addRow([k, v]);
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

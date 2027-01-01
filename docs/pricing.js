// Wspólne obliczenia dla generatora HTML i kalkulatora. Wszystkie kwoty w groszach.
const drivePlannerPricing = (() => {
  const modules = [
    {
      id: 'documentation',
      title: 'Elektroniczna karta kursanta i książka ewidencji',
      label: 'Dokumentacja',
      currentPercent: 0,
      targetPercent: 50
    }
  ];
  const currency = new Intl.NumberFormat('pl-PL', {style:'currency', currency:'PLN', useGrouping:'always'});
  const money = grosze => currency.format(grosze / 100);
  const surcharge = (base, percent) => Math.round(base * percent / 100);

  function amounts(net) {
    const vat = Math.round(net * 23 / 100);
    return {net, vat, gross:net + vat};
  }

  function quote(rate, selected = []) {
    const base = amounts(rate * 100);
    const extras = selected.map(item => ({
      label: item.label,
      current: amounts(surcharge(base.net, item.currentPercent)),
      target: amounts(surcharge(base.net, item.targetPercent))
    }));
    const total = period => amounts(extras.reduce((sum, item) => sum + item[period].net, base.net));
    const current = total('current');
    return {
      net: money(current.net),
      gross: money(current.gross) + ' brutto / mies.',
      vat: money(current.vat),
      yearNet: money(current.net * 12),
      yearGross: money(current.gross * 12),
      comparison: extras.length ? comparison(base, extras, current, total('target')) : ''
    };
  }

  function comparison(base, extras, current, target) {
    function table(period, months) {
      function row(label, amount, style = '') {
        const className = style ? ' class="'+style+'"' : '';
        return '<tr'+className+'><th scope="row">'+label+'</th>'
          + '<td>'+money(amount.net * months)+'</td><td>'+money(amount.gross * months)+'</td></tr>';
      }
      const label = months === 1 ? 'Koszty miesięczne' : 'Koszty roczne';
      return '<table aria-label="'+label+'"><thead><tr><th scope="col">'+period+'</th>'
        + '<th scope="col">Netto</th><th scope="col">Brutto</th></tr></thead><tbody>'
        + row('Abonament podstawowy', base)
        + extras.map(item => row(item.label+' teraz', item.current)).join('')
        + row('Razem teraz', current, 'current-total')
        + extras.map(item => row(item.label+' docelowo', item.target)).join('')
        + row('Razem docelowo', target, 'target-total')
        + '</tbody></table>';
    }
    return table('Miesięcznie', 1) + table('Rocznie', 12);
  }

  return {modules, quote, surcharge};
})();
if (typeof module !== 'undefined') module.exports = drivePlannerPricing;

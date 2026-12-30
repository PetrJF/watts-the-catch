const sites = [
  { name: 'PowerGuardian', description: 'Household bills, tariffs, Direct Debits and appliance costs.', url: 'https://powerguardian.co.uk/tools' },
  { name: 'EVGuardian', description: 'Charging costs using your own mix of home and public charging.', url: 'https://evguardian.co.uk/ev-charging-cost-calculator' },
  { name: 'EnergySector', description: 'Business electricity bills and questions for your supplier.', url: 'https://energysector.co.uk/check' },
  { name: 'AI Energy Intelligence', description: 'UK data-centre project stages and their supporting evidence.', url: 'https://aienergyintelligence.co.uk/uk-data-centre-tracker' }
];

export function renderRelatedEnergySites({ esc, external, placement }) {
  return `<section class="related-energy-sites" data-related-energy-sites aria-labelledby="related-energy-heading">
    <div class="related-energy-intro"><h2 id="related-energy-heading">Find the right specialist tool</h2><p>${placement === 'journey' ? 'Prefer to go straight to a tool? Choose the site that fits your question.' : 'For the next check, choose the site that fits your question.'}</p></div>
    <ul class="related-energy-list">${sites.map(site => `<li><h3><a href="${external(site.url, placement + '-specialist-tools')}">${esc(site.name)}</a></h3><p>${esc(site.description)}</p></li>`).join('')}</ul>
    <p class="related-energy-disclosure">These sites are also published by Peter Flynn. The linked tools and tracker are free to use; some sites offer paid services or earn commissions.</p>
  </section>`;
}

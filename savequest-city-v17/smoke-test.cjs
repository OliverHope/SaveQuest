/* SaveQuest v17: courses, financial practice, charts and accounting regressions. */
'use strict';
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const suites=['course-state-test.cjs','debt-test.cjs','equity-test.cjs','portfolio-test.cjs','safety-art-test.cjs','safety-test.cjs','prototype-access-test.cjs','new-course-integration-test.cjs','bank-tool-test.cjs','bank-tool-ui-test.cjs','external-cash-test.cjs','market-tool-test.cjs','hub-model-test.cjs','practice-test.cjs','chart-test.cjs','hub-ui-test.cjs','hub-integration-test.cjs','hub-prototype-test.cjs','product-flow-test.cjs','newcity-rewards-test.cjs','audit-regression-test.cjs','product-upgrade-test.cjs','clock-history-test.cjs','profile-leaderboard-test.cjs','leaderboard-city-test.cjs','icons-test.cjs','hosting-test.cjs','capital-test.cjs','asset-colors-test.cjs','leaderboard-investment-test.cjs','economy-test.cjs','market-decisions-test.cjs','city-market-test.cjs','shared-market-test.cjs','living-city-test.cjs','reports-test.cjs','orders-test.cjs','investor-test.cjs'];
for(const name of suites)execFileSync(process.execPath,[path.join(__dirname,name)],{stdio:'inherit'});
console.log('PASS all '+suites.length+' SaveQuest v17 interaction, artwork, migration, persistence, chart, practice, audit and accounting suites.');

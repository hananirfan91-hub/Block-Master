import { runCampaignValidation } from './levelValidator';

const report = runCampaignValidation(6000);
console.log(JSON.stringify(report, null, 2));
if (report.invalidLevelsCount > 0 || report.duplicateConfigurationsCount > 0) {
  process.exit(1);
}

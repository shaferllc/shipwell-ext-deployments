import DetailDeploymentsCard from './DetailDeploymentsCard.vue';

const DEPLOY_ICON =
  '<svg class="detail-tab-icon-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>';

window.__registerDetailTabExtension({
  id: 'deployments',
  label: 'Deployments',
  description: 'Manage deployment environments, trigger deploys, and view deployment history for team projects.',
  version: '1.0.0',
  icon: DEPLOY_ICON,
  component: DetailDeploymentsCard,
});

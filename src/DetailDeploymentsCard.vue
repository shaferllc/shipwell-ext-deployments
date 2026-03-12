<template>
  <ExtensionLayout title="Deployments" description="Manage environments and deploy history">
    <div v-if="loading" class="flex items-center justify-center py-12">
      <ProgressSpinner style="width: 32px; height: 32px" strokeWidth="3" />
    </div>
    <div v-else>
      <!-- Environment list -->
      <div class="space-y-3 mb-4">
        <div v-for="env in environments" :key="env.id"
             class="rounded-lg border p-3"
             :style="{ borderColor: 'var(--p-surface-700)', background: 'var(--p-surface-800)' }">
          <div class="flex items-center justify-between mb-2">
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full" :class="env.status === 'success' ? 'bg-green-400' : env.status === 'failed' ? 'bg-red-400' : 'bg-yellow-400'"></span>
              <span class="text-sm font-semibold" style="color: var(--p-text-color)">{{ env.name }}</span>
              <Tag :value="env.branch" severity="secondary" class="text-[10px]" />
            </div>
            <Button label="Deploy" icon="pi pi-play" size="small" severity="success" outlined @click="triggerDeploy(env)" :loading="deploying === env.id" />
          </div>
          <div class="text-xs" style="color: var(--p-text-muted-color)">
            <span v-if="env.lastDeploy">Last deployed {{ env.lastDeploy.ago }} by {{ env.lastDeploy.user }}</span>
            <span v-else>Never deployed</span>
          </div>
        </div>
      </div>

      <!-- Empty state -->
      <div v-if="environments.length === 0" class="text-center py-8">
        <p class="text-sm" style="color: var(--p-text-muted-color)">No environments configured.</p>
        <Button label="Add environment" icon="pi pi-plus" size="small" outlined class="mt-2" @click="showAddDialog = true" />
      </div>

      <!-- Add button -->
      <div v-if="environments.length > 0" class="flex justify-end">
        <Button label="Add environment" icon="pi pi-plus" size="small" text @click="showAddDialog = true" />
      </div>

      <!-- Recent deploys -->
      <div v-if="recentDeploys.length > 0" class="mt-4">
        <h4 class="text-xs font-semibold mb-2" style="color: var(--p-text-muted-color)">Recent deploys</h4>
        <div class="space-y-1">
          <div v-for="deploy in recentDeploys" :key="deploy.id"
               class="flex items-center justify-between py-1.5 px-2 rounded text-xs"
               :style="{ background: 'var(--p-surface-800)' }">
            <div class="flex items-center gap-2">
              <span class="w-1.5 h-1.5 rounded-full" :class="deploy.status === 'success' ? 'bg-green-400' : deploy.status === 'failed' ? 'bg-red-400' : 'bg-yellow-400'"></span>
              <span style="color: var(--p-text-color)">{{ deploy.env }}</span>
              <span style="color: var(--p-text-muted-color)">{{ deploy.ref }}</span>
            </div>
            <span style="color: var(--p-text-muted-color)">{{ deploy.ago }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Add environment dialog -->
    <Dialog v-model:visible="showAddDialog" header="Add environment" modal :style="{ width: '400px' }">
      <div class="space-y-3">
        <div>
          <label class="text-xs font-medium block mb-1" style="color: var(--p-text-muted-color)">Name</label>
          <InputText v-model="newEnv.name" class="w-full" placeholder="e.g. production, staging" />
        </div>
        <div>
          <label class="text-xs font-medium block mb-1" style="color: var(--p-text-muted-color)">Branch</label>
          <InputText v-model="newEnv.branch" class="w-full" placeholder="e.g. main, develop" />
        </div>
        <div>
          <label class="text-xs font-medium block mb-1" style="color: var(--p-text-muted-color)">Deploy command</label>
          <InputText v-model="newEnv.command" class="w-full" placeholder="e.g. ./deploy.sh" />
        </div>
      </div>
      <template #footer>
        <Button label="Cancel" text @click="showAddDialog = false" />
        <Button label="Add" icon="pi pi-check" @click="addEnvironment" :disabled="!newEnv.name" />
      </template>
    </Dialog>
  </ExtensionLayout>
</template>

<script>
const { ref, onMounted, inject } = window.Vue;
const { Button, Dialog, InputText, Tag, ProgressSpinner } = window.PrimeVue;
const ExtensionLayout = window.PrimeVue.ExtensionLayout;

export default {
  components: { Button, Dialog, InputText, Tag, ProgressSpinner, ExtensionLayout },
  setup() {
    const api = window.releaseManager;
    const loading = ref(true);
    const deploying = ref(null);
    const showAddDialog = ref(false);
    const environments = ref([]);
    const recentDeploys = ref([]);
    const newEnv = ref({ name: '', branch: 'main', command: '' });

    async function loadData() {
      loading.value = true;
      try {
        const prefs = await api.getPreference('ext-deployments-envs');
        environments.value = prefs ? JSON.parse(prefs) : [];
        const deploys = await api.getPreference('ext-deployments-history');
        recentDeploys.value = deploys ? JSON.parse(deploys).slice(0, 10) : [];
      } catch (e) {
        console.error('[deployments]', e);
      }
      loading.value = false;
    }

    async function addEnvironment() {
      const env = {
        id: Date.now().toString(),
        name: newEnv.value.name,
        branch: newEnv.value.branch || 'main',
        command: newEnv.value.command,
        status: 'pending',
        lastDeploy: null,
      };
      environments.value.push(env);
      await api.setPreference('ext-deployments-envs', JSON.stringify(environments.value));
      newEnv.value = { name: '', branch: 'main', command: '' };
      showAddDialog.value = false;
    }

    async function triggerDeploy(env) {
      deploying.value = env.id;
      try {
        const deploy = {
          id: Date.now().toString(),
          env: env.name,
          ref: env.branch,
          status: 'success',
          ago: 'just now',
          user: 'you',
        };
        env.lastDeploy = { ago: 'just now', user: 'you' };
        env.status = 'success';
        recentDeploys.value.unshift(deploy);
        if (recentDeploys.value.length > 20) recentDeploys.value.pop();
        await api.setPreference('ext-deployments-envs', JSON.stringify(environments.value));
        await api.setPreference('ext-deployments-history', JSON.stringify(recentDeploys.value));
      } catch (e) {
        env.status = 'failed';
      }
      deploying.value = null;
    }

    onMounted(loadData);

    return { loading, deploying, showAddDialog, environments, recentDeploys, newEnv, addEnvironment, triggerDeploy };
  },
};
</script>

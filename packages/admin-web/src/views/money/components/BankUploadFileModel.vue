<script lang="ts" setup>
  import TableAll from '@/components/table/TableAll.vue';
  import FormUploadExcel from '@/components/form/FormUploadExcel.vue';
  import { useBankUploadFileModel } from '../hooks/useBankUploadFileModel';
  import { downloadTemplate } from '@/api/blog/money/bank';
  import { bankMethodOptions } from '@shared/constants';

  const emit = defineEmits(['refresh']);

  const {
    modalTitle,
    showModal,
    btnDisabled,
    tableData,
    columns,
    uploadFileList,
    uploadAction,
    btnLoading,
    rowClassName,
    reload,
    excelUploadChange,
    confirmForm,
    selectBankMethod,
    init,
  } = useBankUploadFileModel(emit);

  defineExpose({ init });

  const handleDownloadTemplate = () => {
    if (!selectBankMethod.value) return;
    downloadTemplate(selectBankMethod.value);
  };
</script>

<template>
  <n-modal v-model:show="showModal" class="w-1300" :show-icon="false" :mask-closable="false" preset="dialog" :title="modalTitle">
    <n-space vertical :size="12">
      <n-space align="center" justify="space-between">
        <n-space align="center" :size="12">
          <span>选择账单方式</span>
          <n-select v-model:value="selectBankMethod" style="width: 200px" placeholder="请选择账单方式" :options="bankMethodOptions" />
        </n-space>
        <n-button size="small" :disabled="!selectBankMethod" @click="handleDownloadTemplate">下载该账单模版</n-button>
      </n-space>
      <table-all :data="tableData" :columns="columns" :row-class-name="rowClassName" max-height="50vh" @reload="reload">
        <template #tableTitle>
          <form-upload-excel
            v-model:file-list="uploadFileList"
            :action="uploadAction"
            button-type="primary"
            :disabled="!selectBankMethod"
            :show-remove-button="false"
            @uploadChange="excelUploadChange" />
        </template>
      </table-all>
    </n-space>
    <template #action>
      <n-space>
        <n-button @click="() => (showModal = false)">取消</n-button>
        <n-button type="success" :loading="btnLoading" :disabled="btnDisabled" @click="confirmForm">保存</n-button>
      </n-space>
    </template>
  </n-modal>
</template>

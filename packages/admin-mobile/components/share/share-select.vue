<template>
  <u-select
    v-model="showSelect"
    :preserve-selection="false"
    :default-value="[selectIndex]"
    :list="list"
    :title="title"
    @confirm="onConfirm"
    @cancel="onCancel" />
</template>

<script lang="ts" setup>
  import { computed } from 'vue';

  export interface SelectOption {
    label: string;
    value: number | string;
    [key: string]: string | number;
  }

  const props = withDefaults(
    defineProps<{
      modelValue: boolean;
      title?: string;
      list?: SelectOption[];
      currentValue?: number | string;
      labelKey?: string;
      valueKey?: string;
    }>(),
    {
      title: '请选择',
      list: () => [],
      labelKey: 'label',
      valueKey: 'value',
    }
  );

  const emit = defineEmits<{
    (e: 'update:modelValue', val: boolean): void;
    (e: 'confirm', item: any | any[]): void;
  }>();

  const showSelect = computed({
    get: () => props.modelValue,
    set: (val: boolean) => {
      if (props.modelValue !== val) emit('update:modelValue', val);
    },
  });

  const selectIndex = computed(() => {
    const idx = props.list.findIndex((o) => String(o[props.valueKey]) === String(props.currentValue));
    console.log(idx, 'idx', props.currentValue, props.list);
    return idx >= 0 ? idx : 0;
  });

  function onConfirm(e: any) {
    emit('confirm', e);
    emit('update:modelValue', false);
  }

  function onCancel() {
    emit('update:modelValue', false);
  }
</script>

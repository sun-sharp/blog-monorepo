<template>
  <view
    class="share-long-press"
    :class="{ 'share-long-press--block': block }"
    @touchstart="onTouchStart"
    @touchmove="onTouchMove"
    @touchend="onTouchEnd"
    @touchcancel="onTouchCancel"
    @contextmenu="onContextMenu"
    @click="onClick">
    <slot />
  </view>
</template>

<script setup>
  import { onUnmounted } from 'vue';

  defineOptions({
    name: 'ShareLongPress',
  });

  const props = defineProps({
    // 长按触发时长，默认 500ms
    duration: {
      type: Number,
      default: 500,
    },
    // 是否禁用长按
    disabled: {
      type: Boolean,
      default: false,
    },
    // 手指移动超过多少 px 取消长按，防抖容错
    moveThreshold: {
      type: Number,
      default: 10,
    },
    // 长按触发后是否阻止本次 click（防止长按后连带触发外层点击）
    preventClickAfterLongpress: {
      type: Boolean,
      default: true,
    },
    // 是否块级布局
    block: {
      type: Boolean,
      default: false,
    },
  });

  const emit = defineEmits(['longpress', 'touchstart', 'touchmove', 'touchend', 'touchcancel', 'click']);

  let timer = null;
  let startEvent = null;
  let startTouch = null;
  let longPressed = false;

  function clearTimer() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function getTouch(e) {
    return (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || null;
  }

  function onTouchStart(e) {
    emit('touchstart', e);

    clearTimer();
    longPressed = false;

    if (props.disabled) return;

    startEvent = e;
    startTouch = getTouch(e);

    timer = setTimeout(() => {
      timer = null;
      longPressed = true;

      // 如需震动反馈，可打开
      // uni.vibrateShort && uni.vibrateShort({ type: 'light' })

      // 抛出长按事件，携带 touchstart 事件和触摸坐标（方便自定义弹窗定位）
      emit('longpress', startEvent, startTouch);
    }, props.duration);
  }

  function onTouchMove(e) {
    emit('touchmove', e);

    if (timer === null || !startTouch) return;

    const touch = getTouch(e);
    if (!touch) return;

    const startX = startTouch.clientX != null ? startTouch.clientX : startTouch.pageX;
    const startY = startTouch.clientY != null ? startTouch.clientY : startTouch.pageY;
    const currentX = touch.clientX != null ? touch.clientX : touch.pageX;
    const currentY = touch.clientY != null ? touch.clientY : touch.pageY;

    if (Math.abs(currentX - startX) > props.moveThreshold || Math.abs(currentY - startY) > props.moveThreshold) {
      clearTimer();
    }
  }

  function onTouchEnd(e) {
    emit('touchend', e);
    clearTimer();
  }

  function onTouchCancel(e) {
    emit('touchcancel', e);
    clearTimer();
    longPressed = false;
  }

  // 拦截 Web 端右键/长按图片菜单
  function onContextMenu(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (e && e.stopPropagation) e.stopPropagation();
  }

  function onClick(e) {
    if (props.preventClickAfterLongpress && longPressed) {
      longPressed = false;
      if (e && typeof e.stopPropagation === 'function') {
        e.stopPropagation();
      }
      return;
    }

    longPressed = false;
    emit('click', e);
  }

  onUnmounted(clearTimer);
</script>

<style scoped>
  .share-long-press {
    display: inline-block;
    vertical-align: middle;
    position: relative;
    /* 防止组件内文字被误选中 */
    -webkit-user-select: none;
    user-select: none;
  }

  .share-long-press--block {
    display: block;
    width: 100%;
  }

  /* ==========================================
   关键：解决 Web端 / 移动端 H5 长按图片
   弹出系统默认菜单（保存图片、复制等）的问题
   ========================================== */
  .share-long-press :deep(img),
  .share-long-press :deep(image) {
    -webkit-touch-callout: none; /* iOS 禁用长按菜单 */
    -webkit-user-select: none; /* 禁用文本/图片选择 */
    user-select: none;
    -webkit-user-drag: none; /* 阻止图片拖拽 */
    pointer-events: auto; /* 保证图片自身或父级能正常接收触摸事件 */
  }

  /* 如果你的组件内部包含 input 或 textarea 需要输入，恢复其默认选中行为 */
  .share-long-press :deep(input),
  .share-long-press :deep(textarea) {
    -webkit-user-select: auto;
    user-select: auto;
  }
</style>

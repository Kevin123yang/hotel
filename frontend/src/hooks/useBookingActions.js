import { useState } from 'react';
import { createBooking, deleteBooking, updateBooking } from '../api.js';
import { shiftCalendarDate } from '../dateUtils.js';

export default function useBookingActions(onDataChanged) {
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [formConfig, setFormConfig] = useState(null);
  const [mutationBusy, setMutationBusy] = useState(false);
  const [mutationError, setMutationError] = useState('');

  function openBookingDetails(roomId, booking, selectedDate) {
    setMutationError('');
    setSelectedBooking({ roomId, booking, selectedDate });
  }

  function closeBookingDetails() {
    setSelectedBooking(null);
    setMutationError('');
  }

  function openCreateForm(roomId, checkIn) {
    setMutationError('');
    setFormConfig({
      mode: 'create',
      initialValues: {
        roomId,
        guestName: '',
        rent: '',
        memo: '',
        checkIn,
        checkOut: shiftCalendarDate(checkIn, 1),
      },
    });
  }

  function openEditForm() {
    const { booking, roomId } = selectedBooking;

    setMutationError('');
    setFormConfig({
      mode: 'edit',
      bookingId: booking.id,
      initialValues: {
        roomId,
        guestName: booking.guestName,
        rent: booking.rent ?? '',
        memo: booking.memo ?? '',
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
      },
    });
    setSelectedBooking(null);
  }

  function closeForm() {
    if (mutationBusy) return;

    setFormConfig(null);
    setMutationError('');
  }

  async function handleFormSubmit(values) {
    setMutationBusy(true);
    setMutationError('');

    try {
      if (formConfig.mode === 'edit') {
        await updateBooking(formConfig.bookingId, values);
      } else {
        await createBooking(values);
      }

      setFormConfig(null);
      onDataChanged();
    } catch (error) {
      setMutationError(error.message || '保存预订失败，请稍后重试。');
    } finally {
      setMutationBusy(false);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      `确定删除 ${selectedBooking.roomId} 的这条预订吗？删除后对应日期将恢复为空房。`,
    );
    if (!confirmed) return;

    setMutationBusy(true);
    setMutationError('');

    try {
      await deleteBooking(selectedBooking.booking.id);

      setSelectedBooking(null);
      onDataChanged();
    } catch (error) {
      setMutationError(error.message || '删除预订失败，请稍后重试。');
    } finally {
      setMutationBusy(false);
    }
  }

  return {
    selectedBooking,
    formConfig,
    mutationBusy,
    mutationError,
    openBookingDetails,
    closeBookingDetails,
    openCreateForm,
    openEditForm,
    closeForm,
    handleFormSubmit,
    handleDelete,
  };
}
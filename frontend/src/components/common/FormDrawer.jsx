import { useId } from 'react';
import { Save } from 'lucide-react';
import { useConfirm } from '../../context/ConfirmContext';
import { Drawer } from '../dialogs/Overlay';
import { FormError } from './Fields';

/** Right-side drawer wrapping a short form: validation summary, Save/Cancel, unsaved-changes guard. */
export default function FormDrawer({ onClose, title, subtitle, form, onSave, submitLabel = 'Save', width = 'md', children, extraFooter }) {
  const fid = useId();
  const confirm = useConfirm();
  const cancel = async () => {
    if (form.dirty && !(await confirm({ title: 'Discard unsaved changes?', message: 'Your changes have not been saved and will be lost.', confirmLabel: 'Discard', cancelLabel: 'Keep editing', tone: 'danger' }))) return;
    onClose();
  };
  return (
    <Drawer open onClose={onClose} title={title} subtitle={subtitle} width={width} dirty={form.dirty}
      footer={(
        <>
          {extraFooter}
          <button type="button" className="btn btn-secondary" onClick={cancel}>Cancel</button>
          <button type="submit" form={fid} className="btn btn-primary" disabled={form.saving}><Save className="h-4 w-4" aria-hidden="true" />{form.saving ? 'Saving…' : submitLabel}</button>
        </>
      )}>
      <form id={fid} onSubmit={form.submit(onSave)} noValidate className="space-y-4">
        <FormError message={form.formError} />
        {children}
      </form>
    </Drawer>
  );
}

import { ComponentProps, lazy, Suspense } from 'react';
import { Skeleton } from '@mui/material';

const Editor = lazy(() => import('./editor'));

/** O editor pesa: o arquivo dele só chega quando aparece na tela */
const ReactQuillEditor = (props: ComponentProps<typeof Editor>) => (
  <Suspense
    fallback={
      <Skeleton variant="rounded" height={222} sx={{ borderRadius: '8px' }} />
    }
  >
    <Editor {...props} />
  </Suspense>
);

export default ReactQuillEditor;

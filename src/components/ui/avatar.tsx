import { Avatar as ChakraAvatar } from '@chakra-ui/react';
import type { Ref } from 'react';

type ImageProps = React.ImgHTMLAttributes<HTMLImageElement>;

export interface AvatarProps extends ChakraAvatar.RootProps {
  name?: string;
  src?: string;
  srcSet?: string;
  loading?: ImageProps['loading'];
  icon?: React.ReactElement;
  fallback?: React.ReactNode;
  ref?: Ref<HTMLDivElement>;
}

export function Avatar({
  ref,
  name,
  src,
  srcSet,
  loading,
  icon,
  fallback,
  children,
  ...rest
}: AvatarProps) {
  return (
    <ChakraAvatar.Root ref={ref} {...rest}>
      <ChakraAvatar.Fallback name={name}>
        {icon || fallback}
      </ChakraAvatar.Fallback>
      <ChakraAvatar.Image src={src} srcSet={srcSet} loading={loading} />
      {children}
    </ChakraAvatar.Root>
  );
}

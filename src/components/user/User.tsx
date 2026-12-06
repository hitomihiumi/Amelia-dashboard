"use client";

import React, { forwardRef } from "react";
import classNames from "classnames";

import { AvatarWFrame, AvatarWFrameProps } from "./AvatarWFrame";
import { Text, Skeleton, Tag, TagProps, Column, Row } from "@once-ui-system/core";

interface UserProps {
  tag?: string;
  tagProps?: TagProps;
  loading?: boolean;
  avatarProps?: AvatarWFrameProps;
  className?: string;
}

const User = forwardRef<HTMLDivElement, UserProps>(
  ({ tagProps = {}, loading = false, avatarProps = {}, className }, ref) => {
    const { src, value, empty, ...restAvatarProps } = avatarProps;
    const isEmpty = empty || (!src && !value);

    return (
      <Row ref={ref} vertical="center" gap="8" className={classNames(className)}>
        <AvatarWFrame
          size="m"
          src={src}
          value={value}
          empty={isEmpty}
          loading={loading}
          {...restAvatarProps}
        />
      </Row>
    );
  },
);

User.displayName = "User";

export { User };
export type { UserProps };

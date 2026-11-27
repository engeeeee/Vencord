/*
 * Vencord, a Discord client mod
 * Copyright (c) 2023 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { CopyIcon, DeleteIcon } from "@components/Icons";
import { Decoration } from "@plugins/decor/lib/api";
import { useCurrentUserDecorationsStore } from "@plugins/decor/lib/stores/CurrentUserDecorationsStore";
import { cl } from "@plugins/decor/ui";
import { copyToClipboard } from "@utils/clipboard";
import { confirmAction } from "@utils/discord";
import { ContextMenuApi, Menu, UserStore } from "@webpack/common";

export default function DecorationContextMenu({ decoration }: { decoration: Decoration; }) {
    const { delete: deleteDecoration } = useCurrentUserDecorationsStore();

    return <Menu.Menu
        navId={cl("decoration-context-menu")}
        onClose={ContextMenuApi.closeContextMenu}
        aria-label="装饰选项"
    >
        <Menu.MenuItem
            id={cl("decoration-context-menu-copy-hash")}
            label="复制装饰哈希"
            icon={CopyIcon}
            leadingAccessory={{ type: "icon", icon: CopyIcon }}
            action={() => copyToClipboard(decoration.hash)}
        />
        {decoration.authorId === UserStore.getCurrentUser().id &&
            <Menu.MenuItem
                id={cl("decoration-context-menu-delete")}
                label="删除装饰"
                color="danger"
                icon={DeleteIcon}
                leadingAccessory={{ type: "icon", icon: DeleteIcon }}
                action={() => {
                    confirmAction({
                        title: "删除装饰",
                        subtitle: `确定要删除 ${decoration.alt} 吗？`,
                        confirmText: "删除",
                        cancelText: "取消",
                        onConfirm: () => deleteDecoration(decoration)
                    });
                }}
            />
        }
    </Menu.Menu>;
}

import * as vscode from "vscode";
import { BookmarksTreeDataProvider } from "./bookmarks-tree-data-provider.js";
import { Bookmark } from "./bookmark.js";
import {
  COMMAND_ADD,
  COMMAND_DELETE,
  COMMAND_FILTER,
  COMMAND_CLEAR_FILTER,
  COMMAND_OPEN,
  COMMAND_REFRESH,
  COMMAND_RENAME,
} from "./keys.js";

export function activate(context: vscode.ExtensionContext) {
  const bookmarksTreeDataProvider = new BookmarksTreeDataProvider(context);
  vscode.window.registerTreeDataProvider(
    "bookmarks",
    bookmarksTreeDataProvider,
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(COMMAND_ADD, (uri?: vscode.Uri) => {
      if (uri) {
        bookmarksTreeDataProvider.addBookmark(uri);
      } else {
        const activeEditor = vscode.window.activeTextEditor;
        if (activeEditor) {
          bookmarksTreeDataProvider.addBookmark(activeEditor.document.uri);
        } else {
          vscode.window.showWarningMessage("No active file to bookmark.");
        }
      }
    }),
    vscode.commands.registerCommand(COMMAND_DELETE, (node: Bookmark) => {
      bookmarksTreeDataProvider.removeBookmark(node);
    }),
    vscode.commands.registerCommand(COMMAND_RENAME, async (node: Bookmark) => {
      const newLabel = await vscode.window.showInputBox({
        prompt: "Enter new label for bookmark",
        value: node.label,
      });
      if (newLabel) {
        bookmarksTreeDataProvider.renameBookmark(node, newLabel);
      }
    }),
    vscode.commands.registerCommand(COMMAND_OPEN, async (node: Bookmark) => {
      // Reveal in explorer for all items
      vscode.commands.executeCommand("revealInExplorer", node.uri);

      // Additionally open files in editor (but not directories or missing files)
      if (!node.isDirectory && node.exists) {
        await vscode.window.showTextDocument(node.uri);
      }
    }),
    vscode.commands.registerCommand(COMMAND_REFRESH, () => {
      bookmarksTreeDataProvider.refresh();
    }),
    vscode.commands.registerCommand(COMMAND_FILTER, async () => {
      const query = await vscode.window.showInputBox({
        prompt: "Filter bookmarks",
        placeHolder: "Type to filter...",
      });
      bookmarksTreeDataProvider.filter(query || "");
    }),
    vscode.commands.registerCommand(COMMAND_CLEAR_FILTER, () => {
      bookmarksTreeDataProvider.clearFilter();
    }),
  );
}

// This method is called when your extension is deactivated
export function deactivate() {}

import * as vscode from "vscode";
import { COMMAND_OPEN } from "./keys.js";

export class Bookmark extends vscode.TreeItem {
  constructor(
    public label: string,
    public readonly uri: vscode.Uri,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState,
    public readonly isDirectory: boolean = false,
    public readonly exists: boolean = true,
  ) {
    super(exists ? label : `${label} (missing)`, collapsibleState);
    this.tooltip = this.uri.fsPath;
    this.resourceUri = this.uri;

    // Set folder icon for directories
    if (isDirectory) {
      this.iconPath = vscode.ThemeIcon.Folder;
    }

    this.command = {
      command: COMMAND_OPEN,
      title: "Open Bookmark",
      arguments: [this],
    };
    this.contextValue = "bookmark";
  }
}

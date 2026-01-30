import * as vscode from "vscode";
import { Bookmark } from "./bookmark.js";
import { STORAGE_KEY, CONTEXT_IS_FILTERED } from "./keys.js";

export class BookmarksTreeDataProvider implements vscode.TreeDataProvider<Bookmark> {
  private _onDidChangeTreeData: vscode.EventEmitter<
    Bookmark | undefined | null | void
  > = new vscode.EventEmitter<Bookmark | undefined | null | void>();
  readonly onDidChangeTreeData: vscode.Event<
    Bookmark | undefined | null | void
  > = this._onDidChangeTreeData.event;

  private bookmarks: Bookmark[] = [];
  private filterQuery: string = "";

  constructor(private context: vscode.ExtensionContext) {
    this.loadBookmarks().then(() => this.refresh());
  }

  getTreeItem(element: Bookmark): vscode.TreeItem {
    return element;
  }

  getChildren(element?: Bookmark): Thenable<Bookmark[]> {
    if (element) {
      return Promise.resolve([]);
    }
    if (this.filterQuery) {
      return Promise.resolve(
        this.bookmarks.filter((b) =>
          b.label.toLowerCase().includes(this.filterQuery.toLowerCase()),
        ),
      );
    }
    return Promise.resolve(this.bookmarks);
  }

  filter(query: string) {
    this.filterQuery = query;
    this.updateFilterContext();
    this.refresh();
  }

  clearFilter() {
    this.filterQuery = "";
    this.updateFilterContext();
    this.refresh();
  }

  private updateFilterContext() {
    vscode.commands.executeCommand(
      "setContext",
      CONTEXT_IS_FILTERED,
      this.filterQuery !== "",
    );
  }

  async addBookmark(uri: vscode.Uri) {
    const existing = this.bookmarks.find(
      (b) => b.uri.toString() === uri.toString(),
    );
    if (existing) {
      return;
    }

    // Default label is the basename of the file/folder
    const label = uri.path
      ? uri.path.split("/").pop() || uri.path
      : uri.fsPath.split(/[\\/]/).pop() || uri.toString();

    // Detect if it's a directory
    let isDirectory = false;
    try {
      const stat = await vscode.workspace.fs.stat(uri);
      isDirectory = (stat.type & vscode.FileType.Directory) !== 0;
    } catch (error) {
      // If stat fails, assume it's a file (or handle as needed)
      console.warn(`Could not stat URI: ${uri.toString()}`, error);
    }

    const bookmark = new Bookmark(
      label,
      uri,
      vscode.TreeItemCollapsibleState.None,
      isDirectory,
      true, // exists = true when adding
    );
    this.bookmarks.push(bookmark);
    this.saveBookmarks();
    this.refresh();
  }

  removeBookmark(bookmark: Bookmark) {
    this.bookmarks = this.bookmarks.filter((b) => b !== bookmark);
    this.saveBookmarks();
    this.refresh();
  }

  renameBookmark(bookmark: Bookmark, newLabel: string) {
    bookmark.label = newLabel;
    this.saveBookmarks(); // We need to save the new label
    this.refresh();
  }

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  private saveBookmarks() {
    const check = this.bookmarks.map((b) => ({
      label: b.label,
      uri: b.uri.toString(),
      isDirectory: b.isDirectory,
    }));
    this.context.workspaceState.update(STORAGE_KEY, check);
  }
  async loadBookmarks() {
    const data =
      this.context.workspaceState.get<
        { label: string; uri: string; isDirectory?: boolean }[]
      >(STORAGE_KEY);
    if (data) {
      // Load bookmarks and check if they still exist
      const bookmarkPromises = data.map(async (d) => {
        const uri = vscode.Uri.parse(d.uri);
        let exists = true;
        try {
          await vscode.workspace.fs.stat(uri);
        } catch (error) {
          exists = false;
        }
        return new Bookmark(
          d.label,
          uri,
          vscode.TreeItemCollapsibleState.None,
          d.isDirectory || false,
          exists,
        );
      });
      this.bookmarks = await Promise.all(bookmarkPromises);
    }
  }
}

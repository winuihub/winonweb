# Recipes

Code for what goes wrong most often between a prototype and its app. Change the names, and take only what you need.

## The window

As large as the prototype, with a title bar as high as the starter's, and a theme that reaches the window's own buttons.

```xml
<Window.SystemBackdrop><MicaBackdrop /></Window.SystemBackdrop>
<Grid x:Name="Root">
    <Grid.RowDefinitions>
        <RowDefinition Height="Auto" />
        <RowDefinition Height="*" />
    </Grid.RowDefinitions>
    <TitleBar x:Name="AppTitleBar" Title="App name">
        <TitleBar.Resources>
            <!-- Without content in it, a title bar is 32 high. -->
            <x:Double x:Key="TitleBarCompactHeight">48</x:Double>
        </TitleBar.Resources>
        <TitleBar.IconSource><FontIconSource Glyph="&#xE74C;" /></TitleBar.IconSource>
    </TitleBar>
    <NavigationView x:Name="Navigation" Grid.Row="1" AutomationProperties.Name="Pages" Header="Home"
                    IsBackButtonVisible="Collapsed" OpenPaneLength="240" SelectionChanged="Navigation_SelectionChanged">
        <NavigationView.MenuItems>
            <NavigationViewItem x:Name="HomeItem" Content="Home">
                <NavigationViewItem.Icon><FontIcon Glyph="&#xE80F;" /></NavigationViewItem.Icon>
            </NavigationViewItem>
        </NavigationView.MenuItems>
        <Frame x:Name="ContentFrame" IsNavigationStackEnabled="False" />
    </NavigationView>
</Grid>
```

```csharp
public MainWindow()
{
    InitializeComponent();
    ExtendsContentIntoTitleBar = true;
    SetTitleBar(AppTitleBar);
    AppWindow.TitleBar.PreferredHeightOption = TitleBarHeightOption.Tall;
    SetSize(1100, 720);
    Navigation.SelectedItem = HomeItem;
}

/// <summary>AppWindow counts physical pixels, and a frame around the content. ResizeClient is wrong with a title bar of your own.</summary>
private void SetSize(int width, int height)
{
    var scale = GetDpiForWindow(WinRT.Interop.WindowNative.GetWindowHandle(this)) / 96.0;
    var frameWidth = AppWindow.Size.Width - AppWindow.ClientSize.Width;
    var frameHeight = AppWindow.Size.Height - AppWindow.ClientSize.Height;
    AppWindow.Resize(new((int)(width * scale) + frameWidth, (int)(height * scale) + frameHeight));
}

/// <summary>Windows draws the window's buttons, so they have a theme of their own.</summary>
private void ShowTheme(ElementTheme theme)
{
    Root.RequestedTheme = theme;
    AppWindow.TitleBar.PreferredTheme = theme switch
    {
        ElementTheme.Light => TitleBarTheme.Light,
        ElementTheme.Dark => TitleBarTheme.Dark,
        _ => TitleBarTheme.UseDefaultAppMode,
    };
}

private void Navigation_SelectionChanged(NavigationView sender, NavigationViewSelectionChangedEventArgs args)
{
    sender.Header = args.IsSettingsSelected ? "Settings" : "Home";
    ContentFrame.Navigate(args.IsSettingsSelected ? typeof(SettingsPage) : typeof(HomePage), null, args.RecommendedNavigationTransitionInfo);
}

[System.Runtime.InteropServices.DllImport("user32.dll")]
private static extern uint GetDpiForWindow(nint window);
```

## Dialogs

A dialog is not inside the page: it needs the page's `XamlRoot` and its theme. A second one at the same time throws.

```csharp
private static bool isOpen;

public static async Task<bool> AskAsync(ContentDialog dialog, FrameworkElement owner)
{
    if (isOpen) return false;
    isOpen = true;
    try
    {
        dialog.XamlRoot = owner.XamlRoot;
        dialog.RequestedTheme = owner.ActualTheme;
        return await dialog.ShowAsync() == ContentDialogResult.Primary;
    }
    finally
    {
        isOpen = false;
    }
}
```

A dialog in a file of its own does not get WinUI's current style by itself: it has square corners, and looks like Windows 10.

```xml
<ContentDialog x:Class="MyApp.EditDialog" Style="{StaticResource DefaultContentDialogStyle}">
```

A form with errors under its fields. The focus has to wait: during the event, the dialog still has it on the button.

```csharp
private void Dialog_PrimaryButtonClick(ContentDialog sender, ContentDialogButtonClickEventArgs args)
{
    NameError.Text = string.IsNullOrWhiteSpace(NameBox.Text) ? "Enter a name." : "";
    if (NameError.Text.Length == 0) return;
    args.Cancel = true;
    DispatcherQueue.TryEnqueue(() => NameBox.Focus(FocusState.Programmatic));
}
```

For a question before deleting: `DefaultButton = ContentDialogButton.Close`.

## Narrow and wide

Give both states a trigger. Without one on the narrow state, a page that is opened in a narrow window starts as the wide one,
and switches only when the window is resized. The states go on the first element in the page.

```xml
<VisualStateManager.VisualStateGroups>
    <VisualStateGroup>
        <VisualState x:Name="Narrow">
            <VisualState.StateTriggers><AdaptiveTrigger MinWindowWidth="0" /></VisualState.StateTriggers>
        </VisualState>
        <VisualState x:Name="Wide">
            <VisualState.StateTriggers><AdaptiveTrigger MinWindowWidth="641" /></VisualState.StateTriggers>
            <VisualState.Setters><Setter Target="Body.Margin" Value="56,16,56,36" /></VisualState.Setters>
        </VisualState>
    </VisualStateGroup>
</VisualStateManager.VisualStateGroups>
```

## A list with more above it

Totals and buttons that scroll away with the list go in `ListView.Header`. Rows as wide as the list need
`HorizontalContentAlignment="Stretch"`.

```xml
<ListView ItemsSource="{x:Bind ViewModel.Items}" SelectionMode="None" IsItemClickEnabled="True">
    <ListView.Header><!-- cards, buttons --></ListView.Header>
    <ListView.ItemContainerStyle>
        <Style TargetType="ListViewItem" BasedOn="{StaticResource DefaultListViewItemStyle}">
            <Setter Property="HorizontalContentAlignment" Value="Stretch" />
        </Style>
    </ListView.ItemContainerStyle>
</ListView>
```

With groups, `ItemsSource` is the view of a `CollectionViewSource` with `IsSourceGrouped="True"`. A list that is sometimes
grouped and sometimes not changes its `ItemsSource` between that view and the plain collection.

## Money and dates

Where people choose the currency in the app, `ToString("C")` shows the wrong one. `CurrencyFormatter` neither rounds nor
groups by itself.

```csharp
public static string Money(double amount, string currency) // "USD"
{
    var formatter = new Windows.Globalization.NumberFormatting.CurrencyFormatter(currency) { IsGrouped = true };
    formatter.ApplyRoundingForCurrency(Windows.Globalization.NumberFormatting.RoundingAlgorithm.RoundHalfUp);
    return formatter.Format(amount);
}

/// <summary>In the order of the user's region. For CalendarDatePicker.DateFormat, use its Patterns[0].</summary>
public static readonly Windows.Globalization.DateTimeFormatting.DateTimeFormatter Date = new("month.abbreviated day year.full");
```

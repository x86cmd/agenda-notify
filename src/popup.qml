// Aviso que fica na tela até ser fechado, com um pulso leve para chamar atenção.
// Uso: qml6 src/popup.qml -- <titulo> <corpo> <urgente:0|1> <posicao:0,1,2...>
import QtQuick
import QtQuick.Window

Window {
    id: janela

    readonly property var args: {
        const a = Qt.application.arguments;
        const i = a.indexOf('--');
        return i >= 0 ? a.slice(i + 1) : [];
    }
    readonly property string titulo: args[0] || 'Google Agenda'
    readonly property string corpo: args[1] || ''
    readonly property bool urgente: args[2] === '1'
    readonly property int posicao: Number(args[3] || 0)
    readonly property color destaque: urgente ? '#e5484d' : '#4c8dff'
    readonly property int margem: 16

    width: 380
    height: conteudo.implicitHeight + 32
    x: Screen.virtualX + Screen.width - width - margem
    y: Screen.virtualY + margem + posicao * (height + 10)
    visible: true
    color: 'transparent'
    title: 'Google Agenda'
    flags: Qt.Window | Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint

    Rectangle {
        id: cartao
        anchors.fill: parent
        radius: 12
        color: '#1f2228'
        border.width: 2
        border.color: janela.destaque
        opacity: 0
        transform: Translate { id: deslize; x: 60 }

        // Entrada: desliza da direita
        ParallelAnimation {
            running: true
            NumberAnimation { target: cartao; property: 'opacity'; to: 1; duration: 280; easing.type: Easing.OutCubic }
            NumberAnimation { target: deslize; property: 'x'; to: 0; duration: 280; easing.type: Easing.OutCubic }
        }

        // Pulso leve na borda, para sempre
        SequentialAnimation on border.color {
            loops: Animation.Infinite
            ColorAnimation { to: Qt.lighter(janela.destaque, 1.6); duration: 900; easing.type: Easing.InOutSine }
            ColorAnimation { to: janela.destaque; duration: 900; easing.type: Easing.InOutSine }
        }

        Column {
            id: conteudo
            anchors { left: parent.left; right: parent.right; top: parent.top; margins: 16 }
            spacing: 6

            Row {
                width: parent.width
                spacing: 10

                Text {
                    id: sino
                    text: '🔔'
                    font.pixelSize: 20
                    transformOrigin: Item.Top
                    // Balança a cada poucos segundos
                    SequentialAnimation on rotation {
                        loops: Animation.Infinite
                        NumberAnimation { to: 14; duration: 90 }
                        NumberAnimation { to: -12; duration: 140 }
                        NumberAnimation { to: 8; duration: 120 }
                        NumberAnimation { to: 0; duration: 100 }
                        PauseAnimation { duration: 2600 }
                    }
                }

                Text {
                    width: parent.width - sino.width - fechar.width - 20
                    text: janela.titulo
                    color: '#f2f3f5'
                    font.pixelSize: 15
                    font.bold: true
                    wrapMode: Text.Wrap
                }

                Text {
                    id: fechar
                    text: '✕'
                    color: areaFechar.containsMouse ? '#ffffff' : '#9aa0a6'
                    font.pixelSize: 16
                    MouseArea {
                        id: areaFechar
                        anchors.fill: parent
                        anchors.margins: -8
                        hoverEnabled: true
                        cursorShape: Qt.PointingHandCursor
                        onClicked: Qt.quit()
                    }
                }
            }

            Text {
                width: parent.width
                // Links viram clicáveis
                text: janela.corpo
                    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
                    .replace(/(https?:\/\/\S+)/g, '<a href="$1" style="color:#8ab4ff">$1</a>')
                    .replace(/\n/g, '<br>')
                textFormat: Text.StyledText
                color: '#c9ccd1'
                font.pixelSize: 13
                wrapMode: Text.Wrap
                onLinkActivated: (link) => Qt.openUrlExternally(link)
                MouseArea {
                    anchors.fill: parent
                    acceptedButtons: Qt.NoButton
                    cursorShape: parent.hoveredLink ? Qt.PointingHandCursor : Qt.ArrowCursor
                }
            }
        }
    }
}

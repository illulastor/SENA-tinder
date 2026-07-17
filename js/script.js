// Umbral para decidir si una carta debe ser desplazada
const DECISION_THRESHOLD = 75

// Bandera para evitar múltiples animaciones simultáneas
let isAnimating = false

// Distancia movida en el eje X al arrastrar una carta
let pullDeltaX = 0

// HISTORIAL: Aquí guardaremos las cartas eliminadas (opcional por si lo usas en otro lado)
let swipedHistory = []

// COPIA ORIGINAL: Aquí guardaremos las cartas clonadas al inicio para poder resetearlas
let originalCards = []

/**
 * Inicia la funcionalidad de arrastre de la carta
 */
function startDrag(event) {
  if (isAnimating) return

  const actualCard = event.target.closest('article')
  if (!actualCard) return

  const startX = event.pageX ?? event.touches[0].pageX

  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onEnd)
  document.addEventListener('touchmove', onMove, { passive: true })
  document.addEventListener('touchend', onEnd, { passive: true })

  function onMove(event) {
    const currentX = event.pageX ?? event.touches[0].pageX
    pullDeltaX = currentX - startX

    if (pullDeltaX === 0) return
    isAnimating = true

    const deg = pullDeltaX / 14
    actualCard.style.transform = `translateX(${pullDeltaX}px) rotate(${deg}deg)`
    actualCard.style.cursor = 'grabbing'

    const opacity = Math.min(Math.abs(pullDeltaX) / 100, 1)
    const isRight = pullDeltaX > 0

    actualCard.querySelectorAll('.choice').forEach(el => el.style.opacity = 0)

    const choiceEl = isRight
      ? actualCard.querySelector('.choice.like')
      : actualCard.querySelector('.choice.nope')

    if (choiceEl) choiceEl.style.opacity = opacity
  }

  function onEnd(event) {
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onEnd)
    document.removeEventListener('touchmove', onMove)
    document.removeEventListener('touchend', onEnd)

    const decisionMade = Math.abs(pullDeltaX) >= DECISION_THRESHOLD

    if (decisionMade) {
      const goRight = pullDeltaX >= 0
      actualCard.classList.add(goRight ? 'go-right' : 'go-left')
      
      swipedHistory.push(actualCard)

      actualCard.addEventListener('transitionend', () => {
        actualCard.remove()
        isAnimating = false
        pullDeltaX = 0
      }, { once: true })
    } else {
      actualCard.classList.add('reset')
      actualCard.querySelectorAll('.choice').forEach(choice => {
        choice.style.opacity = 0
      })

      actualCard.addEventListener('transitionend', () => {
        actualCard.removeAttribute('style')
        actualCard.classList.remove('reset')
        pullDeltaX = 0
        isAnimating = false
      }, { once: true })
    }
  }
}

/**
 * Simula la salida de la carta activa hacia un lado (para los botones del footer)
 */
function triggerDecision(direction) {
  if (isAnimating) return

  const activeCard = document.querySelector('.cards article:last-of-type')
  if (!activeCard) return

  isAnimating = true
  activeCard.removeAttribute('style')

  const choiceClass = direction === 'right' ? '.choice.like' : '.choice.nope'
  const choiceEl = activeCard.querySelector(choiceClass)
  if (choiceEl) {
    choiceEl.style.opacity = 1
  }

  void activeCard.offsetWidth

  const className = direction === 'right' ? 'go-right' : 'go-left'
  activeCard.classList.add(className)

  swipedHistory.push(activeCard)

  activeCard.addEventListener('transitionend', () => {
    activeCard.remove()
    isAnimating = false
  }, { once: true })
}

/**
 * REINICIAR MAZO: Restaura todas las cartas a su estado inicial original
 */
function resetAllCards() {
  if (isAnimating) return
  isAnimating = true

  const cardsContainer = document.querySelector('.cards')
  if (!cardsContainer) return

  // 1. Limpiamos cualquier carta que quede actualmente en el contenedor
  const currentCards = cardsContainer.querySelectorAll('article')
  currentCards.forEach(card => card.remove())

  // 2. Vaciamos nuestro historial de swipes
  swipedHistory = []

  // 3. Volvemos a insertar clones de las cartas originales que guardamos al cargar la página
  originalCards.forEach(cardHtml => {
    // Clonamos el nodo para no alterar la plantilla original guardada en memoria
    const cardClone = cardHtml.cloneNode(true)
    
    // Nos aseguramos de limpiar clases de movimiento pasadas y ocultar indicadores
    cardClone.classList.remove('go-left', 'go-right', 'reset')
    cardClone.removeAttribute('style')
    cardClone.querySelectorAll('.choice').forEach(choice => {
      choice.style.opacity = 0
    })

    // Agregamos una clase temporal para hacer una animación bonita de aparición ('fade-in')
    cardClone.style.opacity = '0'
    cardClone.style.transform = 'scale(0.9) translateY(10px)'
    
    cardsContainer.appendChild(cardClone)
    
    // Forzamos un sutil retraso para animar la aparición de cada carta devuelta
    setTimeout(() => {
      cardClone.style.transition = 'opacity 0.4s ease, transform 0.4s ease'
      cardClone.style.opacity = '1'
      cardClone.style.transform = 'scale(1) translateY(0)'
      
      // Limpiamos los estilos de transición temporales una vez termine de aparecer
      cardClone.addEventListener('transitionend', () => {
        cardClone.removeAttribute('style')
      }, { once: true })
    }, 50)
  })

  // Desbloqueamos las animaciones un momento después de restaurar todo
  setTimeout(() => {
    isAnimating = false
  }, 400)
}

// Inicialización de gestores de eventos de arrastre
document.addEventListener('mousedown', startDrag)
document.addEventListener('touchstart', startDrag, { passive: true })

document.addEventListener('DOMContentLoaded', function () {
  
  // GUARDAR COPIA DEL MAZO INICIAL:
  // Guardamos las cartas originales antes de que el usuario interactúe con ellas.
  // Las guardamos en orden inverso porque la primera carta visualizada es la última del DOM.
  const initialCards = document.querySelectorAll('.cards article')
  originalCards = Array.from(initialCards)

  // Botón cerrar / NOPE (X roja)
  const btnRemove = document.querySelector('button.is-remove')
  if (btnRemove) {
    btnRemove.addEventListener('click', function () {
      triggerDecision('left')
    })
  }

  // Botón corazón / LIKE (Corazón verde)
  const btnFav = document.querySelector('button.is-fav')
  if (btnFav) {
    btnFav.addEventListener('click', function () {
      triggerDecision('right')
    })
  }

  // Botón estrella azul (Super Match)
  const btnStar = document.querySelector('button.is-star')
  if (btnStar) {
    btnStar.addEventListener('click', function () {
      triggerDecision('right')
    })
  }

  //ODO EL MAZO)
  const btnUndo = document.querySelector('button.is-undo')
  if (btnUndo) {
    btnUndo.addEventListener('click', function () {
      resetAllCards() // <--- Ejecuta el reset completo de todas las cartas
    })
  }

  // Botón rayo morado (Boost)
  const btnZap = document.querySelector('button.is-zap')
  if (btnZap) {
    btnZap.addEventListener('click', function () {
      console.log('Boost activado')
    })
  }
})
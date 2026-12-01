import MapKit
import UIKit

final class PindropModule: ExactModule {
    override class var views: [String: ExactNativeFactory] {
        ["pindrop-map": ExactNativeFactory { props, events in
            PindropMap(props: props, events: events)
        }]
    }
}
let exactModule: ExactModule.Type = PindropModule.self

private struct Position: Decodable {
    let owner: String
    let label: String
    let latitudeE6: Int
    let longitudeE6: Int
    var coordinate: CLLocationCoordinate2D {
        CLLocationCoordinate2D(latitude: Double(latitudeE6) / 1e6, longitude: Double(longitudeE6) / 1e6)
    }
}

private final class LiveDot: MKAnnotationView {
    private let halo = CAGradientLayer()
    private let centre = CALayer()
    private static let blue = UIColor(red: 0.20, green: 0.41, blue: 0.92, alpha: 1)
    override init(annotation: MKAnnotation?, reuseIdentifier: String?) {
        super.init(annotation: annotation, reuseIdentifier: reuseIdentifier)
        bounds.size = CGSize(width: 44, height: 44)
        halo.type = .radial
        halo.frame = bounds
        halo.startPoint = CGPoint(x: 0.5, y: 0.5)
        halo.endPoint = CGPoint(x: 1, y: 0.5)
        halo.colors = [Self.blue.withAlphaComponent(0.38).cgColor, Self.blue.withAlphaComponent(0).cgColor]
        layer.addSublayer(halo)
        centre.frame = CGRect(x: 14, y: 14, width: 16, height: 16)
        centre.cornerRadius = 8
        centre.backgroundColor = Self.blue.cgColor
        centre.borderWidth = 2
        centre.borderColor = UIColor.white.cgColor
        layer.addSublayer(centre)
        canShowCallout = true
        isAccessibilityElement = true
        displayPriority = .required
        NotificationCenter.default.addObserver(self, selector: #selector(updatePulse), name: UIAccessibility.reduceMotionStatusDidChangeNotification, object: nil)
        updatePulse()
    }
    required init?(coder: NSCoder) { nil }
    @objc private func updatePulse() {
        halo.removeAnimation(forKey: "pulse")
        guard !UIAccessibility.isReduceMotionEnabled else { return }
        let pulse = CABasicAnimation(keyPath: "transform.scale")
        pulse.fromValue = 0.86
        pulse.toValue = 1.12
        pulse.duration = 1.4
        pulse.timingFunction = CAMediaTimingFunction(name: .easeInEaseOut)
        pulse.autoreverses = true
        pulse.repeatCount = .infinity
        halo.add(pulse, forKey: "pulse")
    }
}

private final class DotDelegate: NSObject, MKMapViewDelegate {
    func mapView(_ mapView: MKMapView, viewFor annotation: MKAnnotation) -> MKAnnotationView? {
        guard annotation is MKPointAnnotation else { return nil }
        let dot = mapView.dequeueReusableAnnotationView(withIdentifier: "live", for: annotation)
        dot.accessibilityLabel = annotation.title ?? nil
        return dot
    }
}

private final class PindropMap: ExactNativeInstance {
    private let map = MKMapView()
    private let delegate = DotDelegate()
    private var annotations: [String: MKPointAnnotation] = [:]
    private var previous: [String: String] = [:]
    init(props: [String: String], events: ExactNativeEvents) {
        super.init(events: events)
        let configuration = MKStandardMapConfiguration(emphasisStyle: .muted)
        configuration.pointOfInterestFilter = .excludingAll
        map.preferredConfiguration = configuration
        map.delegate = delegate
        map.register(LiveDot.self, forAnnotationViewWithReuseIdentifier: "live")
        map.accessibilityLabel = "Current locations"
        apply(props)
        events.load()
    }
    override var view: ExactNativeView { map }
    override func setProps(_ props: [String: String]) throws { apply(props) }

    private func apply(_ props: [String: String]) {
        if previous["focused"] != props["focused"] || previous["latitude"] != props["latitude"] || previous["longitude"] != props["longitude"],
           let lat = Double(props["latitude"] ?? ""), let lon = Double(props["longitude"] ?? "") {
            let coordinate = CLLocationCoordinate2D(latitude: lat, longitude: lon)
            if previous.isEmpty || previous["focused"] != props["focused"] {
                let followingDevice = props["focused"] == "true"
                let region = MKCoordinateRegion(center: coordinate,
                    latitudinalMeters: followingDevice ? 3900 : 20_000,
                    longitudinalMeters: followingDevice ? 3200 : 16_000)
                map.setRegion(region, animated: !previous.isEmpty && !UIAccessibility.isReduceMotionEnabled)
            } else {
                map.setCenter(coordinate, animated: true)
            }
        }
        defer { previous = props }
        guard previous["points"] != props["points"],
              let data = props["points"]?.data(using: .utf8),
              let positions = try? JSONDecoder().decode([Position].self, from: data) else { return }
        let active = Set(positions.map(\.owner))
        for owner in Array(annotations.keys) where !active.contains(owner) {
            if let dot = annotations.removeValue(forKey: owner) { map.removeAnnotation(dot) }
        }
        for position in positions {
            let existing = annotations[position.owner]
            let dot = existing ?? MKPointAnnotation()
            dot.title = position.label
            dot.coordinate = position.coordinate
            if existing == nil {
                annotations[position.owner] = dot
                map.addAnnotation(dot)
            }
        }
    }
}
